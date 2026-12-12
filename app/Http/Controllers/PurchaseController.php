<?php

namespace App\Http\Controllers;

use Barryvdh\DomPDF\Facade\Pdf;
use App\Http\Requests\StorePurchaseRequest;
use App\Models\Purchase;
use App\Models\Supplier;
use App\Models\Medicine;
use App\Models\AuditLog;
use App\Models\ProductBatch;
use App\Services\GoogleAIService;
use App\Services\InventoryService;
use App\Services\PurchaseUnitConverter;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class PurchaseController extends Controller
{
    private function checkOwnerAccess()
    {
        $user = auth()->user();
        $roleSlug = $user->role->slug ?? '';

        if (!in_array($roleSlug, ['superadmin', 'owner'])) {
            abort(403, 'Unauthorized action.');
        }
    }

    public function index(Request $request)
    {
        $trashed = $request->boolean('trashed', false);

        $purchases = Purchase::with(['supplier' => fn ($q) => $q->withTrashed(), 'user:id,name', 'details.medicine' => function($q) {
            $q->withTrashed();
        }])
        ->when($trashed, fn($q) => $q->onlyTrashed(), fn($q) => $q->withoutTrashed())
        ->latest($trashed ? 'deleted_at' : 'created_at')
        ->orderByDesc('id')
        ->paginate(25)
        ->withQueryString();

        $trashedCount = Purchase::onlyTrashed()->count();

        return Inertia::render('Purchases/Index', [
            'purchases'    => $purchases,
            'trashed'      => $trashed,
            'trashedCount' => $trashedCount,
        ]);
    }

    public function create()
    {
        return Inertia::render('Purchases/Create', [
            'suppliers'     => Supplier::where('is_active', true)->get(),
            'medicines'     => Medicine::select('id', 'name', 'sku', 'base_unit')->get(),
            'supplierTypes' => \App\Models\SupplierType::all(),
            'categories'    => \App\Models\MedicineCategory::where('is_active', true)->get(),
            'racks'         => \App\Models\Rack::where('is_active', true)->get(),
        ]);
    }

    public function store(StorePurchaseRequest $request)
    {
        $validated = $request->validated();

        $lines = app(PurchaseUnitConverter::class)->convertItems($validated['items']);

        DB::beginTransaction();
        try {
            $totalAmount = array_sum(array_column($lines, 'subtotal'));

            $purchase = Purchase::create([
                'internal_receipt_number' => $validated['internal_receipt_number'],
                'invoice_number' => strtoupper($validated['invoice_number']),
                'supplier_id' => $validated['supplier_id'],
                'user_id' => auth()->id(),
                'purchase_date' => $validated['purchase_date'],
                'total_amount' => $totalAmount,
                'status' => 'completed',
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($lines as $line) {
                // quantity/purchase_price = SATUAN DASAR (stok & HPP); angka faktur asli disimpan di kolom purchase_*.
                $detail = $purchase->details()->create([
                    'medicine_id' => $line['medicine_id'],
                    'batch_number' => strtoupper($line['batch_number']),
                    'expired_date' => $line['expired_date'],
                    'uom' => $line['uom'],
                    'conversion_factor' => $line['conversion_factor'],
                    'purchase_qty' => $line['purchase_qty'],
                    'purchase_unit_price' => $line['purchase_unit_price'],
                    'quantity' => $line['base_quantity'],
                    'purchase_price' => $line['base_unit_cost'],
                    'subtotal' => $line['subtotal'],
                ]);

                ProductBatch::create([
                    'medicine_id' => $line['medicine_id'],
                    'purchase_detail_id' => $detail->id,
                    'batch_number' => strtoupper($line['batch_number']),
                    'stock_quantity' => $line['base_quantity'],
                    'expired_date' => $line['expired_date'],
                    'purchase_price' => $line['base_unit_cost'],
                ]);

                InventoryService::syncMedicineStock($line['medicine_id']);
            }

            if (class_exists(AuditLog::class)) {
                AuditLog::record(
                    'pembelian', 
                    'CREATE', 
                    "Mencatat faktur pembelian PBF No: {$purchase->invoice_number} senilai Rp " . number_format($purchase->total_amount, 0, ',', '.')
                );
            }

            DB::commit();

            return redirect()->route('purchases.index')
                ->with('success', "Faktur Pembelian {$purchase->invoice_number} berhasil disimpan.")
                ->with('print_url', route('purchases.print', $purchase->id));

        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['message' => 'Gagal menyimpan transaksi: ' . $this->safeMessage($e)]);
        }
    }

    public function scanInvoice(Request $request)
    {
        $request->validate([
            'invoice_image' => 'required|string|max:7500000',
            'mime_type' => 'required|string|in:image/jpeg,image/png,image/webp'
        ]);

        $prompt = 'Ekstrak data faktur obat ini. Kembalikan HANYA format JSON valid tanpa markdown seperti ini: {"invoice_number": "INV-123", "purchase_date": "YYYY-MM-DD", "items": [{"medicine_name": "Panadol", "quantity": 10, "uom": "Strip", "purchase_price": 5000, "batch_number": "B001", "expired_date": "YYYY-MM-DD"}]}';

        try {
            $base64Image = preg_replace('#^data:image/\w+;base64,#i', '', $request->invoice_image);
            $aiResponse = GoogleAIService::analyzePrescriptionImage($base64Image, $request->mime_type, $prompt);
            
            $result = $aiResponse;
            if (isset($aiResponse['raw_text'])) {
                $cleaned = preg_replace('/```json|```/', '', $aiResponse['raw_text']);
                $result = json_decode(trim($cleaned), true);
            }

            return response()->json($result);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Gagal membaca faktur: ' . $this->safeMessage($e)], 500);
        }
    }

    public function destroy(Purchase $purchase)
    {
        $this->checkOwnerAccess();

        $purchase->load('details');
        
        foreach ($purchase->details as $detail) {
            $batches = ProductBatch::where('purchase_detail_id', $detail->id)->get();
            foreach ($batches as $batch) {
                if ($batch->stock_quantity < $detail->quantity) {
                    return back()->withErrors([
                        'message' => "Faktur pembelian {$purchase->invoice_number} tidak dapat dihapus karena stok obat pada batch '{$batch->batch_number}' telah terjual sebagian atau seluruhnya (sisa stok: {$batch->stock_quantity} dari {$detail->quantity})."
                    ]);
                }
            }
        }

        DB::beginTransaction();
        try {
            $invoiceNumber = $purchase->invoice_number;
            
            foreach ($purchase->details as $detail) {
                ProductBatch::where('purchase_detail_id', $detail->id)->delete();
                InventoryService::syncMedicineStock($detail->medicine_id);
            }

            $purchase->delete();

            if (class_exists(AuditLog::class)) {
                AuditLog::record(
                    'pembelian', 
                    'DELETE', 
                    "Memindahkan faktur pembelian PBF No: {$invoiceNumber} ke keranjang sampah."
                );
            }

            DB::commit();

            return redirect()->route('purchases.index')
                ->with('success', "Faktur pembelian {$invoiceNumber} berhasil dipindahkan ke tong sampah.");

        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['message' => 'Gagal menghapus pembelian: ' . $this->safeMessage($e)]);
        }
    }

    public function bulkDestroy(Request $request)
    {
        $this->checkOwnerAccess();

        $validated = $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'exists:purchases,id',
        ]);

        $purchases = Purchase::with('details')->whereIn('id', $validated['ids'])->get();

        foreach ($purchases as $purchase) {
            foreach ($purchase->details as $detail) {
                $batches = ProductBatch::where('purchase_detail_id', $detail->id)->get();
                foreach ($batches as $batch) {
                    if ($batch->stock_quantity < $detail->quantity) {
                        return back()->withErrors([
                            'message' => "Faktur pembelian {$purchase->invoice_number} tidak dapat dihapus karena stok obat pada batch '{$batch->batch_number}' telah terjual sebagian atau seluruhnya (sisa stok: {$batch->stock_quantity} dari {$detail->quantity})."
                        ]);
                    }
                }
            }
        }

        DB::beginTransaction();
        try {
            $affectedMedicineIds = [];

            foreach ($purchases as $purchase) {
                foreach ($purchase->details as $detail) {
                    $affectedMedicineIds[] = $detail->medicine_id;
                    ProductBatch::where('purchase_detail_id', $detail->id)->delete();
                }
                $purchase->delete();
            }

            $uniqueMedicineIds = array_unique($affectedMedicineIds);
            foreach ($uniqueMedicineIds as $medicineId) {
                InventoryService::syncMedicineStock($medicineId);
            }

            if (class_exists(\App\Models\AuditLog::class)) {
                \App\Models\AuditLog::record('pembelian', 'BULK_DELETE', 'Memindahkan ' . count($purchases) . ' faktur pembelian ke keranjang sampah.');
            }

            DB::commit();
            return redirect()->route('purchases.index')->with('success', count($purchases) . ' faktur pembelian berhasil dipindahkan ke keranjang sampah.');
            
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['message' => 'Gagal menghapus massal: ' . $this->safeMessage($e)]);
        }
    }

    public function restore($id)
    {
        $this->checkOwnerAccess();

        DB::beginTransaction();
        try {
            $purchase = Purchase::onlyTrashed()->with('details')->findOrFail($id);
            $purchase->restore();

            $affectedMedicineIds = [];

            foreach ($purchase->details as $detail) {
                $affectedMedicineIds[] = $detail->medicine_id;
                ProductBatch::onlyTrashed()
                    ->where('purchase_detail_id', $detail->id)
                    ->restore();
            }

            $uniqueMedicineIds = array_unique($affectedMedicineIds);
            foreach ($uniqueMedicineIds as $medicineId) {
                InventoryService::syncMedicineStock($medicineId);
            }

            if (class_exists(\App\Models\AuditLog::class)) {
                \App\Models\AuditLog::record(
                    'pembelian', 
                    'RESTORE', 
                    "Memulihkan arsip faktur pembelian PBF No: {$purchase->invoice_number} dan batch stok obatnya dari keranjang sampah."
                );
            }

            DB::commit();
            return redirect()->route('purchases.trash')
                ->with('success', "Faktur {$purchase->invoice_number} berhasil dipulihkan, data POS dan Monitoring FEFO kembali normal!");

        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['message' => 'Gagal memulihkan data: ' . $this->safeMessage($e)]);
        }
    }

    public function forceDelete($id)
    {
        $this->checkOwnerAccess();

        DB::beginTransaction();
        try {
            $purchase = Purchase::onlyTrashed()->with('details')->findOrFail($id);
            $invoiceNumber = $purchase->invoice_number;

            foreach ($purchase->details as $detail) {
                ProductBatch::onlyTrashed()->where('purchase_detail_id', $detail->id)->forceDelete();
                InventoryService::syncMedicineStock($detail->medicine_id);
            }

            $purchase->details()->delete();
            $purchase->forceDelete();

            if (class_exists(AuditLog::class)) {
                AuditLog::record(
                    'pembelian', 
                    'FORCE DELETE', 
                    "Menghapus PERMANEN faktur pembelian PBF No: {$invoiceNumber} dari database."
                );
            }

            DB::commit();
            return redirect()->route('purchases.trash')
                ->with('success', "Faktur pembelian {$invoiceNumber} berhasil dimusnahkan secara permanen.");

        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['message' => 'Gagal menghapus permanen data: ' . $this->safeMessage($e)]);
        }
    }

    public function bulkRestore(Request $request)
    {
        $this->checkOwnerAccess();

        $validated = $request->validate([
            'ids'   => 'required|array',
            'ids.*' => 'integer',
        ]);

        DB::beginTransaction();
        try {
            $purchases = Purchase::onlyTrashed()->with('details')->whereIn('id', $validated['ids'])->get();
            $affectedMedicineIds = [];

            foreach ($purchases as $purchase) {
                $purchase->restore();
                foreach ($purchase->details as $detail) {
                    $affectedMedicineIds[] = $detail->medicine_id;
                    ProductBatch::onlyTrashed()
                        ->where('purchase_detail_id', $detail->id)
                        ->restore();
                }
            }

            $uniqueMedicineIds = array_unique($affectedMedicineIds);
            foreach ($uniqueMedicineIds as $medicineId) {
                InventoryService::syncMedicineStock($medicineId);
            }

            if (class_exists(\App\Models\AuditLog::class)) {
                \App\Models\AuditLog::record('pembelian', 'BULK_RESTORE', 'Memulihkan ' . count($purchases) . ' faktur pembelian dan batch stok dari tong sampah.');
            }

            DB::commit();
            return redirect()->route('purchases.index', ['trashed' => true])
                ->with('success', count($purchases) . ' faktur pembelian berhasil dipulihkan.');
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['message' => 'Gagal memulihkan massal: ' . $this->safeMessage($e)]);
        }
    }

    public function bulkForceDelete(Request $request)
    {
        $this->checkOwnerAccess();

        $validated = $request->validate([
            'ids'   => 'required|array',
            'ids.*' => 'integer',
        ]);

        DB::beginTransaction();
        try {
            $purchases = Purchase::onlyTrashed()->with('details')->whereIn('id', $validated['ids'])->get();
            $count = $purchases->count();

            foreach ($purchases as $purchase) {
                foreach ($purchase->details as $detail) {
                    ProductBatch::onlyTrashed()->where('purchase_detail_id', $detail->id)->forceDelete();
                    InventoryService::syncMedicineStock($detail->medicine_id);
                }
                $purchase->details()->delete();
                $purchase->forceDelete();
            }

            if (class_exists(AuditLog::class)) {
                AuditLog::record('pembelian', 'FORCE DELETE', "Menghapus PERMANEN {$count} faktur pembelian dari database (bulk).");
            }

            DB::commit();
            return redirect()->route('purchases.index', ['trashed' => true])
                ->with('success', "{$count} faktur pembelian berhasil dihapus secara permanen.");
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['message' => 'Gagal hapus permanen massal: ' . $this->safeMessage($e)]);
        }
    }

    public function printPdf(Purchase $purchase)
    {
        $purchase->load(['supplier' => fn ($q) => $q->withTrashed(), 'user:id,name', 'details.medicine']);
        $pdf = Pdf::loadView('pdf.purchase-receipt', compact('purchase'));
        $pdf->setPaper('a4', 'portrait');

        return $pdf->stream('BPB-' . $purchase->internal_receipt_number . '.pdf', [
            'Content-Type' => 'application/pdf',
        ]);
    }

    public function trash()
    {
        $trashedPurchases = Purchase::onlyTrashed()
            ->with(['supplier' => fn ($q) => $q->withTrashed(), 'user:id,name'])
            ->latest()
            ->orderByDesc('id')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('Purchases/Trash', [
            'purchases' => $trashedPurchases
        ]);
    }
}