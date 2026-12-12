<?php

namespace App\Http\Controllers;

use App\Models\Medicine;
use App\Models\ProductBatch;
use App\Services\BatchQuarantineService;
use App\Services\BatchStatusService;
use Exception;
use Inertia\Inertia;

class BatchMonitorController extends Controller
{
    public function index()
    {
        $batches = ProductBatch::with([
            'medicine' => fn ($q) => $q->withTrashed(),
            'purchaseDetail.medicine' => fn ($q) => $q->withTrashed(),
            'purchaseDetail.purchase.supplier',
        ])
            ->where('stock_quantity', '>', 0)
            ->orderBy('expired_date', 'asc')
            ->get()
            ->map(function ($batch) {
                if (!$batch->medicine || $batch->medicine->trashed()) {
                    $fallback = $batch->purchaseDetail?->medicine;
                    if ($fallback) {
                        $batch->setRelation('medicine', new Medicine([
                            'name' => $fallback->name,
                            'sku' => $fallback->sku ?? 'SKU-LEGACY',
                        ]));
                    }
                }
                $batch->days_left = BatchStatusService::daysLeft($batch->expired_date);
                $batch->fefo_status = BatchStatusService::statusFor($batch->expired_date);

                return $batch;
            });

        return Inertia::render('Purchases/Batches', [
            'batches' => $batches,
            'minSellableDays' => BatchStatusService::minSellableDays(),
        ]);
    }

    public function quarantine(int $id)
    {
        try {
            $batch = BatchQuarantineService::quarantine($id);
        } catch (Exception $e) {
            return back()->with('error', $this->safeMessage($e));
        }

        return back()->with('success', "Batch {$batch->batch_number} dikarantina dan dicatat ke Stock Opname (EXPIRED).");
    }
}
