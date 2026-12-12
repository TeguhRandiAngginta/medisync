<?php

namespace App\Http\Controllers;

use App\Models\CashRegister;
use App\Models\Sale;
use App\Services\PosCheckoutService;
use App\Services\PosSymptomSearchService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PosController extends Controller
{
    public function index(PosSymptomSearchService $searchService)
    {
        $activeShift = CashRegister::where('user_id', auth()->id())
            ->where('status', 'open')
            ->first();

        return Inertia::render('Pos/Index', [
            'medicines'   => $searchService->listCatalogMedicines(),
            'activeShift' => $activeShift,
        ]);
    }

    public function searchMedicines(Request $request, PosSymptomSearchService $searchService)
    {
        return response()->json(
            $searchService->listCatalogMedicines($request->get('q'), 20)
        );
    }

    public function smartSearch(Request $request, PosSymptomSearchService $searchService)
    {
        $validated = $request->validate(['symptoms' => 'required|string|max:300']);

        return response()->json(
            $searchService->searchBySymptoms($validated['symptoms'])
        );
    }

    public function store(Request $request, PosCheckoutService $checkoutService)
    {
        $validated = $request->validate([
            'cart'              => 'required|array|min:1',
            'cart.*.quantity'   => 'required|integer|min:1',
            'cart.*.medicine_id'=> 'nullable|integer',
            'cart.*.id'         => 'nullable|integer',
            'paid_amount'       => 'required_without:payments|nullable|numeric|min:0',
            'payments'          => 'nullable|array',
            'payments.cash'     => 'nullable|numeric|min:0',
            'payments.qris'     => 'nullable|numeric|min:0',
            'payments.transfer' => 'nullable|numeric|min:0',
            'payment_method'    => 'required_without:payments|nullable|string',
            'prescription_id'   => 'nullable|exists:prescriptions,id',
        ]);

        try {
            $invoiceNumber = $checkoutService->processCheckout((int) auth()->id(), $validated);

            return redirect()->back()->with([
                'success'        => 'Transaksi kasir berhasil diproses!',
                'invoice_number' => $invoiceNumber,
            ]);
        } catch (\Exception $e) {
            return back()->withErrors(['message' => 'Gagal memproses transaksi: ' . $this->safeMessage($e)]);
        }
    }

    /**
     * Struk 58mm yang langsung membuka dialog cetak.
     * Superadmin/owner boleh mencetak ulang semua struk; kasir dan apoteker hanya miliknya sendiri.
     */
    public function printReceipt(string $invoice)
    {
        $isOwner = in_array(auth()->user()->role->slug ?? '', ['superadmin', 'owner']);

        $sale = Sale::with(['user:id,name', 'details.medicine' => fn ($q) => $q->withTrashed()])
            ->where('invoice_number', $invoice)
            ->when(!$isOwner, fn ($q) => $q->where('user_id', auth()->id()))
            ->firstOrFail();

        return view('pos.receipt-pdf', compact('sale'));
    }
}
