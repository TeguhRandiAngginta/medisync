<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\ProductBatch;
use Exception;
use Illuminate\Support\Facades\DB;

class BatchQuarantineService
{
    /**
     * Karantina batch BLOCKED/EXPIRED: stok jadi 0, tercatat di stock_adjustments
     * (type EXPIRED) dan audit_logs, atomik dalam satu transaksi.
     */
    public static function quarantine(int $batchId): ProductBatch
    {
        return DB::transaction(function () use ($batchId) {
            $batch = ProductBatch::with('medicine')->where('id', $batchId)->lockForUpdate()->firstOrFail();

            $status = BatchStatusService::statusFor($batch->expired_date);
            if (!BatchStatusService::isQuarantinable($status)) {
                throw new Exception("Batch {$batch->batch_number} berstatus {$status} dan tidak dapat dikarantina.");
            }

            if ($batch->stock_quantity <= 0) {
                throw new Exception("Batch {$batch->batch_number} sudah tidak memiliki sisa stok.");
            }

            $qty = $batch->stock_quantity;
            $notes = "Karantina otomatis dari Monitoring Batch (status {$status}, ED {$batch->expired_date}).";

            InventoryService::adjustBatchStock($batch->id, 0, 'EXPIRED', $notes);

            AuditLog::record(
                'stok',
                'UPDATE',
                "Karantina batch {$batch->batch_number} obat '" . ($batch->medicine->name ?? '-') . "' ({$status}): sisa {$qty} unit dipindahkan ke Stock Opname (EXPIRED)."
            );

            return $batch->refresh();
        });
    }
}
