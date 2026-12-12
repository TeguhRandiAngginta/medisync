<?php

namespace App\Services;

use App\Models\Medicine;
use App\Models\ProductBatch;
use Illuminate\Support\Carbon;

class AlertService
{
    public static function getExpiringBatches(int $daysThreshold = 90)
    {
        $targetDate = Carbon::today()->addDays($daysThreshold);

        return ProductBatch::with('medicine')
            ->where('stock_quantity', '>', 0)
            ->where('expired_date', '<=', $targetDate)
            ->orderBy('expired_date', 'asc')
            ->get()
            ->map(function ($batch) {
                $unitHpp = (float) ($batch->purchase_price > 0
                    ? $batch->purchase_price
                    : ($batch->medicine->purchase_price ?? 0));
                $batch->days_left = BatchStatusService::daysLeft($batch->expired_date);
                $batch->status_label = BatchStatusService::statusFor($batch->expired_date);
                $batch->unit_hpp = $unitHpp;
                $batch->estimated_value = round($unitHpp * (int) $batch->stock_quantity, 2);
                return $batch;
            });
    }

    public static function getLowStockMedicines()
    {
        return Medicine::lowStock()->get();
    }
}