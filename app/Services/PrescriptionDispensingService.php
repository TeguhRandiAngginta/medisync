<?php

namespace App\Services;

use App\Models\Prescription;
use App\Models\PrescriptionItem;
use Illuminate\Support\Collection;

class PrescriptionDispensingService
{
    public const FULL = 'det';
    public const PARTIAL = 'det_x';
    public const NONE = 'nedet';

    /**
     * Catat jumlah obat resep yang benar-benar diserahkan di kasir (maksimal sebesar jumlah resep).
     *
     * @param Collection<int, array{resolved_id:int, quantity:int}> $cartItems
     */
    public function recordDispensed(Prescription $prescription, Collection $cartItems): void
    {
        $soldByMedicine = $cartItems
            ->groupBy('resolved_id')
            ->map(fn (Collection $rows) => (int) $rows->sum('quantity'));

        foreach ($prescription->items()->get() as $item) {
            $available = $soldByMedicine->get($item->medicine_id, 0);
            $given = min($item->quantity, $available);
            $soldByMedicine->put($item->medicine_id, $available - $given);

            $item->update(['quantity_dispensed' => $given]);
        }
    }

    public function itemMark(PrescriptionItem $item): string
    {
        return match (true) {
            $item->quantity_dispensed <= 0                 => self::NONE,
            $item->quantity_dispensed >= $item->quantity   => self::FULL,
            default                                        => self::PARTIAL,
        };
    }

    public function prescriptionMark(Prescription $prescription): string
    {
        $marks = $prescription->items->map(fn ($item) => $this->itemMark($item));

        return match (true) {
            $marks->every(fn ($m) => $m === self::FULL) && $marks->isNotEmpty() => self::FULL,
            $marks->every(fn ($m) => $m === self::NONE)                         => self::NONE,
            default                                                             => self::PARTIAL,
        };
    }
}
