<?php

namespace App\Repositories;

use App\Models\Medicine;
use App\Models\ProductBatch;
use App\Models\Supplier;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class MedicineMatchingRepository
{
    private const MATCH_THRESHOLD = 0.60;

    /**
     * Cocokkan nama obat hasil ekstraksi AI ke tabel medicines menggunakan fuzzy matching.
     *
     * @return array{medicine: ?Medicine, score: float, candidates: array<int, array<string, mixed>>}
     */
    public function findBestMatch(string $rawName, ?string $dosageStrength = null): array
    {
        $normalizedQuery = $this->normalizeText($rawName);
        if ($normalizedQuery === '') {
            return ['medicine' => null, 'score' => 0.0, 'candidates' => []];
        }

        $queryStrength = $this->extractStrengthNumber($dosageStrength ?: $rawName);
        $baseName = $this->stripStrength($normalizedQuery);
        $searchToken = mb_strlen($baseName) >= 3 ? $baseName : $normalizedQuery;

        $candidates = $this->queryCandidateMedicines($searchToken, $normalizedQuery);

        if ($candidates->isEmpty()) {
            return ['medicine' => null, 'score' => 0.0, 'candidates' => []];
        }

        $scored = $candidates->map(function (Medicine $medicine) use ($normalizedQuery, $baseName, $queryStrength) {
            $nameScore = $this->computeSimilarity($normalizedQuery, $this->normalizeText($medicine->name));
            $baseNameScore = $this->computeSimilarity($baseName, $this->stripStrength($this->normalizeText($medicine->name)));
            $genericScore = $medicine->generic_name
                ? $this->computeSimilarity($baseName, $this->normalizeText($medicine->generic_name))
                : 0.0;

            $score = max($nameScore, ($baseNameScore * 0.92), ($genericScore * 0.85));

            $medStrength = $this->extractStrengthNumber($medicine->dosage_strength ?: $medicine->name);
            if ($queryStrength !== null && $medStrength !== null) {
                if ($queryStrength === $medStrength) {
                    $score = min(1.0, $score + 0.12);
                } else {
                    $score = max(0.0, $score - 0.35);
                }
            }

            return [
                'medicine' => $medicine,
                'score'    => round($score, 4),
            ];
        })
            ->sortByDesc('score')
            ->values();

        $top = $scored->first();
        $matchedMedicine = ($top && $top['score'] >= self::MATCH_THRESHOLD) ? $top['medicine'] : null;

        return [
            'medicine'   => $matchedMedicine,
            'score'      => $top ? $top['score'] : 0.0,
            'candidates' => $scored->take(5)->map(fn ($row) => [
                'id'              => $row['medicine']->id,
                'sku'             => $row['medicine']->sku,
                'name'            => $row['medicine']->name,
                'generic_name'    => $row['medicine']->generic_name,
                'dosage_strength' => $row['medicine']->dosage_strength,
                'base_unit'       => $row['medicine']->base_unit,
                'match_score'     => $row['score'],
            ])->all(),
        ];
    }

    /**
     * Hitung total stok layak jual berdasarkan batch aktif dengan expired_date > batas minimum.
     */
    public function getSellableStock(int $medicineId, string $sellableAfterDate): int
    {
        return (int) ProductBatch::query()
            ->where('medicine_id', $medicineId)
            ->where('stock_quantity', '>', 0)
            ->whereDate('expired_date', '>', $sellableAfterDate)
            ->sum('stock_quantity');
    }

    /**
     * Ambil daftar batch layak jual terurut FEFO (expired_date paling dekat terlebih dahulu).
     *
     * @return Collection<int, ProductBatch>
     */
    public function getSellableBatches(int $medicineId, string $sellableAfterDate): Collection
    {
        return ProductBatch::query()
            ->where('medicine_id', $medicineId)
            ->where('stock_quantity', '>', 0)
            ->whereDate('expired_date', '>', $sellableAfterDate)
            ->orderBy('expired_date', 'asc')
            ->get(['id', 'batch_number', 'expired_date', 'stock_quantity', 'purchase_price']);
    }

    /**
     * Cari obat alternatif dengan generic_name (zat aktif) sama yang memiliki stok layak jual.
     *
     * @return array<int, array<string, mixed>>
     */
    public function findSellableAlternativesByGenericName(
        ?string $genericName,
        ?int $excludeMedicineId,
        string $sellableAfterDate,
        int $limit = 5
    ): array {
        $cleanGeneric = trim((string) $genericName);
        if ($cleanGeneric === '') {
            return [];
        }

        $query = Medicine::query()
            ->where('is_active', true)
            ->when($excludeMedicineId !== null, fn ($q) => $q->where('id', '!=', $excludeMedicineId));

        if ($this->isPostgres()) {
            $query->whereRaw('LOWER(TRIM(generic_name)) = LOWER(TRIM(?))', [$cleanGeneric]);
        } else {
            $query->whereRaw('LOWER(TRIM(generic_name)) = ?', [mb_strtolower($cleanGeneric)]);
        }

        $alternatives = $query
            ->get(['id', 'sku', 'name', 'generic_name', 'dosage_form', 'dosage_strength', 'base_unit', 'selling_price'])
            ->map(function (Medicine $medicine) use ($sellableAfterDate) {
                $sellableStock = $this->getSellableStock($medicine->id, $sellableAfterDate);
                $nearestBatch = $this->getSellableBatches($medicine->id, $sellableAfterDate)->first();

                return [
                    'medicine_id'         => $medicine->id,
                    'sku'                 => $medicine->sku,
                    'name'                => $medicine->name,
                    'generic_name'        => $medicine->generic_name,
                    'dosage_form'         => $medicine->dosage_form,
                    'dosage_strength'     => $medicine->dosage_strength,
                    'base_unit'           => $medicine->base_unit,
                    'selling_price'       => (float) ($medicine->selling_price ?? 0),
                    'sellable_stock'      => $sellableStock,
                    'nearest_expiry_date' => $nearestBatch?->expired_date,
                ];
            })
            ->filter(fn (array $alt) => $alt['sellable_stock'] > 0)
            ->sortByDesc('sellable_stock')
            ->take($limit)
            ->values()
            ->all();

        return $alternatives;
    }

    /**
     * Fuzzy match nama supplier PBF untuk auto-fill form pembelian.
     *
     * @return array{id: int, name: string, match_score: float}|null
     */
    public function findBestSupplierMatch(?string $supplierName): ?array
    {
        $normalized = $this->normalizeText((string) $supplierName);
        if ($normalized === '') {
            return null;
        }

        $suppliers = Supplier::query()
            ->where('is_active', true)
            ->get(['id', 'name']);

        $best = null;
        $bestScore = 0.0;

        foreach ($suppliers as $supplier) {
            $score = $this->computeSimilarity($normalized, $this->normalizeText($supplier->name));
            if ($score > $bestScore) {
                $bestScore = $score;
                $best = $supplier;
            }
        }

        if (!$best || $bestScore < self::MATCH_THRESHOLD) {
            return null;
        }

        return [
            'id'          => $best->id,
            'name'        => $best->name,
            'match_score' => round($bestScore, 4),
        ];
    }

    /**
     * @return Collection<int, Medicine>
     */
    private function queryCandidateMedicines(string $searchToken, string $fullQuery): Collection
    {
        $escaped = addcslashes($searchToken, '%_\\');
        $firstWord = explode(' ', $searchToken)[0] ?? $searchToken;
        $escapedFirst = addcslashes($firstWord, '%_\\');

        $query = Medicine::query()->where('is_active', true);

        if ($this->isPostgres()) {
            $query->where(function ($q) use ($escaped, $escapedFirst) {
                $q->where('name', 'ilike', "%{$escaped}%")
                    ->orWhere('generic_name', 'ilike', "%{$escaped}%")
                    ->orWhere('sku', 'ilike', $escaped);

                if (mb_strlen($escapedFirst) >= 3) {
                    $q->orWhere('name', 'ilike', "%{$escapedFirst}%")
                        ->orWhere('generic_name', 'ilike', "%{$escapedFirst}%");
                }
            });
        } else {
            $lowerToken = mb_strtolower($escaped);
            $lowerFirst = mb_strtolower($escapedFirst);
            $query->where(function ($q) use ($lowerToken, $lowerFirst) {
                $q->whereRaw('LOWER(name) LIKE ?', ["%{$lowerToken}%"])
                    ->orWhereRaw('LOWER(generic_name) LIKE ?', ["%{$lowerToken}%"])
                    ->orWhereRaw('LOWER(sku) LIKE ?', [$lowerToken]);

                if (mb_strlen($lowerFirst) >= 3) {
                    $q->orWhereRaw('LOWER(name) LIKE ?', ["%{$lowerFirst}%"])
                        ->orWhereRaw('LOWER(generic_name) LIKE ?', ["%{$lowerFirst}%"]);
                }
            });
        }

        $directMatches = $query->limit(25)->get();

        // Fallback untuk typo berat (misal OCR salah baca 1-2 karakter pada kata pertama)
        if ($directMatches->isEmpty()) {
            return Medicine::query()
                ->where('is_active', true)
                ->limit(200)
                ->get();
        }

        return $directMatches;
    }

    private function computeSimilarity(string $a, string $b): float
    {
        if ($a === '' || $b === '') {
            return 0.0;
        }

        if ($a === $b) {
            return 1.0;
        }

        similar_text($a, $b, $percent);
        $similarScore = $percent / 100.0;

        $maxLen = max(strlen($a), strlen($b));
        $levScore = ($maxLen > 0 && strlen($a) <= 255 && strlen($b) <= 255)
            ? max(0.0, 1.0 - (levenshtein($a, $b) / $maxLen))
            : $similarScore;

        return ($similarScore * 0.5) + ($levScore * 0.5);
    }

    private function normalizeText(string $text): string
    {
        $clean = preg_replace('/[^a-z0-9\s.,\/%+-]/i', ' ', $text);
        return mb_strtolower(trim((string) preg_replace('/\s+/', ' ', (string) $clean)));
    }

    private function stripStrength(string $text): string
    {
        $stripped = preg_replace('/\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|gr|g|ml|iu|%)?\b/iu', '', $text);
        return trim((string) preg_replace('/\s+/', ' ', (string) $stripped));
    }

    private function extractStrengthNumber(?string $text): ?string
    {
        if ($text === null || trim($text) === '') {
            return null;
        }

        if (preg_match('/\b(\d+(?:[.,]\d+)?)\s*(?:mg|mcg|gr|g|ml|iu|%)?\b/iu', $text, $matches)) {
            return str_replace(',', '.', $matches[1]);
        }

        return null;
    }

    private function isPostgres(): bool
    {
        return DB::getDriverName() === 'pgsql';
    }
}
