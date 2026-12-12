<?php

namespace App\Services;

use App\Models\CashRegister;
use App\Models\Medicine;
use App\Models\Prescription;
use App\Models\Sale;
use App\Models\SaleDetail;
use Exception;
use Illuminate\Support\Facades\DB;

class PosCheckoutService
{
    /**
     * Proses transaksi pembayaran POS secara atomik dengan alokasi batch FEFO.
     *
     * @param  array<string, mixed>  $payload
     */
    public function processCheckout(int $userId, array $payload): string
    {
        return DB::transaction(function () use ($userId, $payload) {
            $prescription = null;
            if (!empty($payload['prescription_id'])) {
                $prescription = Prescription::where('id', $payload['prescription_id'])
                    ->lockForUpdate()
                    ->first();

                if (!$prescription) {
                    throw new Exception('Resep tidak ditemukan.');
                }

                if ($prescription->status !== 'DRAFT') {
                    throw new Exception('Resep ini sudah pernah ditebus.');
                }

                $prescription->update(['status' => 'DISPENSED']);
            }

            // Harga SELALU diambil dari master obat, bukan dari request klien.
            $cartItems = collect($payload['cart'])->map(function (array $item) {
                $item['resolved_id'] = (int) ($item['medicine_id'] ?? $item['id'] ?? 0);
                return $item;
            });

            $medicines = Medicine::where('is_active', true)
                ->whereIn('id', $cartItems->pluck('resolved_id')->unique())
                ->get()
                ->keyBy('id');

            foreach ($cartItems as $item) {
                if (!$medicines->has($item['resolved_id'])) {
                    throw new Exception('Obat dalam keranjang tidak ditemukan atau sudah nonaktif.');
                }
            }

            $invoiceNumber = 'TRX-' . date('YmdHis') . '-' . random_int(1000, 9999);
            $totalAmount = $cartItems->sum(fn ($i) => $i['quantity'] * (float) $medicines[$i['resolved_id']]->selling_price);

            $breakdown = null;
            $paymentMethod = $payload['payment_method'] ?? null;

            if (isset($payload['payments']) && is_array($payload['payments'])) {
                $methods = [
                    'Cash'     => round((float) ($payload['payments']['cash'] ?? 0), 2),
                    'QRIS'     => round((float) ($payload['payments']['qris'] ?? 0), 2),
                    'Transfer' => round((float) ($payload['payments']['transfer'] ?? 0), 2),
                ];
                $paidAmount = round(array_sum($methods), 2);
            } else {
                $paidAmount = round((float) ($payload['paid_amount'] ?? 0), 2);
            }

            if ($paidAmount < round($totalAmount, 2)) {
                throw new Exception('Pembayaran kurang dari total belanja.');
            }
            $changeAmount = round($paidAmount - $totalAmount, 2);

            if (isset($methods)) {
                if ($changeAmount > $methods['Cash']) {
                    throw new Exception('Kembalian melebihi uang tunai yang diterima. Pembayaran non-tunai tidak boleh melebihi total belanja.');
                }

                $breakdown = [
                    'cash_amount'     => round($methods['Cash'] - $changeAmount, 2),
                    'qris_amount'     => $methods['QRIS'],
                    'transfer_amount' => $methods['Transfer'],
                ];

                $used = array_filter($methods, fn ($amount) => $amount > 0);
                $fmt = fn ($n) => rtrim(rtrim(number_format($n, 2, '.', ''), '0'), '.');
                $paymentMethod = count($used) > 1
                    ? implode(' + ', array_map(fn ($name, $amount) => "{$name}: " . $fmt($amount), array_keys($used), $used))
                    : (array_key_first($used) ?? 'Cash');
            }

            $activeShift = CashRegister::where('user_id', $userId)->where('status', 'open')->first();
            if (!$activeShift) {
                throw new Exception('Gagal! Anda belum membuka shift kasir.');
            }

            $sale = Sale::create([
                'invoice_number'   => $invoiceNumber,
                'user_id'          => $userId,
                'cash_register_id' => $activeShift->id,
                'total_amount'     => $totalAmount,
                'subtotal_amount'  => $totalAmount,
                'paid_amount'      => $paidAmount,
                'change_amount'    => $changeAmount,
                'payment_method'   => $paymentMethod,
                ...($breakdown ?? []),
                'sale_date'        => now(),
            ]);

            foreach ($cartItems as $item) {
                $medicineId = $item['resolved_id'];
                $sellingPrice = (float) $medicines[$medicineId]->selling_price;
                $deduction = InventoryService::deductStockFEFO($medicineId, $item['quantity']);
                $unitHpp = is_array($deduction) ? ($deduction['unit_hpp'] ?? 0.0) : (float) $deduction;
                $batchNumber = is_array($deduction) ? ($deduction['batch_number'] ?? 'BATCH-AUTO') : 'BATCH-AUTO';

                $saleDetail = SaleDetail::create([
                    'sale_id'        => $sale->id,
                    'medicine_id'    => $medicineId,
                    'batch_number'   => $batchNumber,
                    'quantity'       => $item['quantity'],
                    'purchase_price' => $unitHpp,
                    'selling_price'  => $sellingPrice,
                    'subtotal'       => $item['quantity'] * $sellingPrice,
                ]);

                if (is_array($deduction) && !empty($deduction['batches'])) {
                    InventoryService::recordSaleDetailBatches($saleDetail->id, $deduction['batches']);
                }
            }

            if ($prescription !== null) {
                app(PrescriptionDispensingService::class)->recordDispensed($prescription, $cartItems);
            }

            return $invoiceNumber;
        });
    }
}
