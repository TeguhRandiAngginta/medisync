<?php

namespace App\Services;

use App\Models\Medicine;
use Illuminate\Validation\ValidationException;

class PurchaseUnitConverter
{
    public const MAX_BASE_QUANTITY = 10000000;

    /**
     * Konversi baris faktur (satuan beli, mis. Box isi 10) ke satuan dasar medicines.base_unit.
     *
     * - Satuan beli == base_unit      : faktor dipaksa 1 (input klien diabaikan).
     * - Satuan beli != base_unit      : conversion_factor wajib diisi (isi satuan dasar per 1 satuan beli).
     * - base_quantity                 : quantity x faktor  (masuk ke stok batch).
     * - base_unit_cost (HPP per dasar): purchase_price / faktor.
     * - subtotal                      : quantity x purchase_price (nilai asli faktur).
     *
     * @param  array<int, array<string, mixed>>  $items
     * @return array<int, array<string, mixed>>
     */
    public function convertItems(array $items): array
    {
        $medicines = Medicine::whereIn('id', collect($items)->pluck('medicine_id')->unique())->get()->keyBy('id');
        $lines = [];
        $errors = [];

        foreach ($items as $i => $item) {
            $medicine = $medicines->get((int) $item['medicine_id']);
            $uom = trim((string) $item['uom']);
            $isBaseUnit = $medicine && mb_strtolower($uom) === mb_strtolower(trim((string) $medicine->base_unit));
            $factor = $isBaseUnit ? 1 : (int) ($item['conversion_factor'] ?? 0);

            if ($factor < 1) {
                $errors["items.{$i}.conversion_factor"] = "Isi per {$uom} wajib diisi untuk obat '{$medicine?->name}' karena satuan dasarnya {$medicine?->base_unit}.";
                continue;
            }

            $qty = (int) $item['quantity'];
            if ($qty * $factor > self::MAX_BASE_QUANTITY) {
                $errors["items.{$i}.quantity"] = "Total satuan dasar untuk obat '{$medicine?->name}' melebihi batas " . number_format(self::MAX_BASE_QUANTITY, 0, ',', '.') . '.';
                continue;
            }
            $price = (float) $item['purchase_price'];

            $lines[$i] = array_merge($item, [
                'uom'                 => $uom,
                'conversion_factor'   => $factor,
                'purchase_qty'        => $qty,
                'purchase_unit_price' => $price,
                'base_quantity'       => $qty * $factor,
                'base_unit_cost'      => round($price / $factor, 2),
                'subtotal'            => round($qty * $price, 2),
            ]);
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        return $lines;
    }
}
