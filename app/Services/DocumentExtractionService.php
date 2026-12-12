<?php

namespace App\Services;

use App\Models\AiDocumentExtraction;
use App\Models\AuditLog;
use App\Repositories\AiDocumentExtractionRepository;
use App\Repositories\MedicineMatchingRepository;
use App\Services\AI\ExtractionSchemas;
use App\Services\AI\ImageCompressor;
use App\Services\AI\OllamaVisionClient;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use InvalidArgumentException;
use Throwable;

class DocumentExtractionService
{
    public const MODE_PRESCRIPTION_CHECK = ExtractionSchemas::MODE_PRESCRIPTION_CHECK;
    public const MODE_PURCHASE_INVOICE = ExtractionSchemas::MODE_PURCHASE_INVOICE;

    public const STATUS_AVAILABLE = 'AVAILABLE';
    public const STATUS_LOW_STOCK = 'LOW_STOCK';
    public const STATUS_OUT_OF_STOCK = 'OUT_OF_STOCK';

    public function __construct(
        private readonly OllamaVisionClient $visionClient,
        private readonly ImageCompressor $imageCompressor,
        private readonly MedicineMatchingRepository $matchingRepository,
        private readonly AiDocumentExtractionRepository $extractionRepository
    ) {}

    /**
     * Jalankan ekstraksi dokumen AI sesuai mode ('prescription_check' atau 'purchase_invoice').
     *
     * @return array<string, mixed>
     */
    public function extract(
        string $mode,
        string $base64Image,
        string $mimeType,
        ?int $userId = null,
        ?string $model = null,
        bool $forceRefresh = false
    ): array {
        if (!in_array($mode, ExtractionSchemas::supportedModes(), true)) {
            throw new InvalidArgumentException("Mode ekstraksi tidak didukung: {$mode}");
        }

        $image = $this->visionClient->validateAndNormalizeImage($base64Image, $mimeType);
        // Kompres sesuai mode (resep: maks 1536px q88; faktur: maks 1024px q78) sebelum dikirim ke Ollama & kunci cache.
        $image = array_merge($image, $this->imageCompressor->compressForMode($image['base64'], $image['mime_type'], $mode));
        $startedAt = hrtime(true);
        $targetModel = $this->resolveModelForMode($mode, $model);

        try {
            $cacheKey = $this->cacheKey($mode, $targetModel, $image['base64']);
            $cachedRaw = (!$forceRefresh && $this->cacheTtl() > 0) ? Cache::get($cacheKey) : null;
            $fromCache = is_array($cachedRaw);

            $ollamaResult = $fromCache
                ? ['data' => $cachedRaw, 'model' => $targetModel]
                : $this->visionClient->extractStructured(
                    $image['base64'],
                    ExtractionSchemas::systemPromptFor($mode),
                    ExtractionSchemas::userPromptFor($mode),
                    ExtractionSchemas::schemaFor($mode),
                    $targetModel
                );

            $rawAiData = $ollamaResult['data'];
            $this->assertRequiredPayloadStructure($mode, $rawAiData);

            // Hanya output mentah AI yang di-cache; status stok FEFO selalu dihitung ulang.
            if (!$fromCache && $this->cacheTtl() > 0) {
                Cache::put($cacheKey, $rawAiData, $this->cacheTtl());
            }

            $matchedResult = $mode === self::MODE_PRESCRIPTION_CHECK
                ? $this->buildPrescriptionCheckResult($rawAiData)
                : $this->buildPurchaseInvoiceResult($rawAiData);

            $processingTimeMs = $this->elapsedMs($startedAt);
            $confidenceScore = $this->resolveConfidenceScore($rawAiData);

            $extraction = $this->extractionRepository->create([
                'user_id'             => $userId,
                'mode'                => $mode,
                'model_name'          => $ollamaResult['model'],
                'source_mime_type'    => $image['mime_type'],
                'source_size_bytes'   => $image['size_bytes'],
                'status'              => AiDocumentExtraction::STATUS_SUCCESS,
                'from_cache'          => $fromCache,
                'processing_time_ms'  => $processingTimeMs,
                'confidence_score'    => $confidenceScore,
                'raw_ai_json'         => $rawAiData,
                'matched_result_json' => $matchedResult,
            ]);

            $this->recordAuditLog($mode, 'CREATE', "Ekstraksi AI ({$mode}) selesai dalam {$processingTimeMs} ms (ID #{$extraction->id}).");

            return array_merge($matchedResult, [
                'extraction_id'      => $extraction->id,
                'mode'               => $mode,
                'model_name'         => $ollamaResult['model'],
                'processing_time_ms' => $processingTimeMs,
                'confidence_score'   => $confidenceScore,
                'from_cache'         => $fromCache,
            ]);
        } catch (Throwable $e) {
            $processingTimeMs = $this->elapsedMs($startedAt);

            $this->extractionRepository->create([
                'user_id'            => $userId,
                'mode'               => $mode,
                'model_name'         => $targetModel,
                'source_mime_type'   => $image['mime_type'],
                'source_size_bytes'  => $image['size_bytes'],
                'status'             => AiDocumentExtraction::STATUS_FAILED,
                'processing_time_ms' => $processingTimeMs,
                'error_message'      => mb_substr($e->getMessage(), 0, 500),
            ]);

            throw $e;
        }
    }

    /**
     * Mode (1): Cek Ketersediaan Resep Dokter dengan validasi stok layak jual FEFO & rekomendasi alternatif.
     *
     * @return array<string, mixed>
     */
    public function extractPrescriptionCheck(
        string $base64Image,
        string $mimeType,
        ?int $userId = null,
        ?string $model = null
    ): array {
        return $this->extract(self::MODE_PRESCRIPTION_CHECK, $base64Image, $mimeType, $userId, $model);
    }

    /**
     * Mode (2): Ekstraksi item faktur pembelian PBF untuk auto-fill form pembelian.
     *
     * @return array<string, mixed>
     */
    public function extractPurchaseInvoice(
        string $base64Image,
        string $mimeType,
        ?int $userId = null,
        ?string $model = null
    ): array {
        return $this->extract(self::MODE_PURCHASE_INVOICE, $base64Image, $mimeType, $userId, $model);
    }

    private function resolveModelForMode(string $mode, ?string $requestedModel): string
    {
        $cleanRequested = trim((string) $requestedModel);
        if ($cleanRequested !== '') {
            $allowed = (array) config('services.ollama.allowed_vision_models', ['qwen2.5vl:3b', 'qwen2.5vl:7b']);
            if (!in_array($cleanRequested, $allowed, true)) {
                throw new InvalidArgumentException("Model vision '{$cleanRequested}' tidak diizinkan.");
            }
            return $cleanRequested;
        }

        return match ($mode) {
            self::MODE_PURCHASE_INVOICE   => trim((string) config('services.ollama.vision_invoice_model', 'qwen2.5vl:3b')),
            self::MODE_PRESCRIPTION_CHECK => trim((string) config('services.ollama.vision_prescription_model', 'qwen2.5vl:7b')),
            default                       => trim((string) config('services.ollama.vision_model', 'qwen2.5vl:7b')),
        };
    }

    private function cacheKey(string $mode, string $model, string $base64): string
    {
        return 'ai_extract:' . hash('sha256', $mode . '|' . $model . '|' . $base64);
    }

    private function cacheTtl(): int
    {
        return max(0, (int) config('services.ollama.cache_ttl', 3600));
    }

    /**
     * Catat verifikasi Human-in-the-Loop dan hitung akurasi per field untuk evaluasi kuantitatif.
     */
    public function recordHumanVerification(AiDocumentExtraction $extraction, array $finalVerifiedData): AiDocumentExtraction
    {
        $rawAi = $extraction->raw_ai_json ?? [];
        [$overallAccuracy, $fieldAccuracies] = $this->evaluateAccuracy($rawAi, $finalVerifiedData, $extraction->mode);

        $updated = $this->extractionRepository->recordVerification(
            $extraction,
            $finalVerifiedData,
            $overallAccuracy,
            $fieldAccuracies
        );

        $this->recordAuditLog(
            $extraction->mode,
            'UPDATE',
            "Verifikasi HITL ekstraksi AI #{$extraction->id} tercatat (akurasi: " . round($overallAccuracy * 100, 2) . '%).'
        );

        return $updated;
    }

    /**
     * @return array<string, mixed>
     */
    private function buildPrescriptionCheckResult(array $rawAiData): array
    {
        $minSellableDays = (int) config('medisync.min_sellable_days', 30);
        $sellableAfterDate = Carbon::today()->addDays($minSellableDays)->toDateString();

        $evaluatedItems = [];
        foreach (($rawAiData['items'] ?? []) as $item) {
            if (!is_array($item)) {
                continue;
            }

            $extractedName = $this->nullableString($item['medicine_name'] ?? null) ?? '';
            if ($extractedName === '') {
                continue;
            }

            $dosageStrength = $this->nullableString($item['dosage_strength'] ?? null);
            $requestedQty = max(1, (int) ($item['quantity'] ?? 1));
            $signa = $this->nullableString($item['signa'] ?? null);
            $itemConfidence = $this->clampScore($item['confidence'] ?? null);

            $matchResult = $this->matchingRepository->findBestMatch($extractedName, $dosageStrength);
            $matchedMedicine = $matchResult['medicine'];

            $sellableStock = 0;
            $status = self::STATUS_OUT_OF_STOCK;
            $alternatives = [];

            if ($matchedMedicine !== null) {
                $sellableStock = $this->matchingRepository->getSellableStock($matchedMedicine->id, $sellableAfterDate);
                $status = $this->determineAvailabilityStatus($sellableStock, $requestedQty);

                if ($status !== self::STATUS_AVAILABLE && !empty($matchedMedicine->generic_name)) {
                    $alternatives = $this->matchingRepository->findSellableAlternativesByGenericName(
                        $matchedMedicine->generic_name,
                        $matchedMedicine->id,
                        $sellableAfterDate
                    );
                }
            } else {
                // Jika nama merek tidak cocok langsung, coba cari alternatif dari zat aktif yang mungkin tertulis
                $alternatives = $this->matchingRepository->findSellableAlternativesByGenericName(
                    $extractedName,
                    null,
                    $sellableAfterDate
                );
            }

            $evaluatedItems[] = [
                'extracted_name'    => $extractedName,
                'dosage_strength'   => $dosageStrength ?: null,
                'requested_qty'     => $requestedQty,
                'signa'             => $signa ?: null,
                'confidence'        => $itemConfidence,
                'status'            => $status,
                'sellable_stock'    => $sellableStock,
                'match_score'       => $matchResult['score'],
                'field_confidences' => [
                    'medicine_name' => $matchedMedicine
                        ? round(min($itemConfidence, (float) $matchResult['score']), 4)
                        : 0.0,
                    'quantity'      => isset($item['quantity']) && (int) $item['quantity'] > 0 ? $itemConfidence : 0.0,
                    'signa'         => $signa !== null && $signa !== '' ? $itemConfidence : 0.0,
                ],
                'matched_medicine'  => $matchedMedicine ? [
                    'id'              => $matchedMedicine->id,
                    'sku'             => $matchedMedicine->sku,
                    'name'            => $matchedMedicine->name,
                    'generic_name'    => $matchedMedicine->generic_name,
                    'dosage_form'     => $matchedMedicine->dosage_form,
                    'dosage_strength' => $matchedMedicine->dosage_strength,
                    'base_unit'       => $matchedMedicine->base_unit,
                    'selling_price'   => (float) ($matchedMedicine->selling_price ?? 0),
                ] : null,
                'alternatives' => $alternatives,
            ];
        }

        $headerConfidence = $this->resolveConfidenceScore($rawAiData);
        $doctorName = $this->nullableString($rawAiData['doctor_name'] ?? null);
        $patientName = $this->sanitizePatientName(
            $this->nullableString($rawAiData['patient_name'] ?? null),
            $doctorName
        );
        $prescriptionDate = $this->normalizeDate($rawAiData['prescription_date'] ?? null);

        return [
            'patient_name'        => $patientName,
            'doctor_name'         => $doctorName,
            'prescription_date'   => $prescriptionDate,
            'notes'               => $this->nullableString($rawAiData['notes'] ?? null),
            'min_sellable_days'   => $minSellableDays,
            'sellable_after_date' => $sellableAfterDate,
            'field_confidences'   => [
                'patient_name'      => $patientName !== null ? $headerConfidence : 0.0,
                'doctor_name'       => $doctorName !== null ? $headerConfidence : 0.0,
                'prescription_date' => $prescriptionDate !== null ? $headerConfidence : 0.0,
            ],
            'items'               => $evaluatedItems,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function buildPurchaseInvoiceResult(array $rawAiData): array
    {
        $supplierName = $this->nullableString($rawAiData['supplier_name'] ?? null);
        $matchedSupplier = $this->matchingRepository->findBestSupplierMatch($supplierName);

        $mappedItems = [];
        foreach (($rawAiData['items'] ?? []) as $item) {
            if (!is_array($item)) {
                continue;
            }

            $extractedName = $this->nullableString($item['medicine_name'] ?? null) ?? '';
            if ($extractedName === '') {
                continue;
            }

            $matchResult = $this->matchingRepository->findBestMatch($extractedName);
            $matchedMedicine = $matchResult['medicine'];
            $batchNumber = $this->nullableString($item['batch_number'] ?? null);
            $rawUom = $this->nullableString($item['uom'] ?? null);
            $normalizedExp = $this->normalizeDate($item['expired_date'] ?? null);
            $itemConfidence = $this->clampScore($item['confidence'] ?? null);
            $rawQty = isset($item['quantity']) ? (int) $item['quantity'] : 0;
            $rawPrice = isset($item['purchase_price']) ? (float) $item['purchase_price'] : 0.0;

            $mappedItems[] = [
                'extracted_name'        => $extractedName,
                'medicine_id'           => $matchedMedicine?->id,
                'matched_medicine_name' => $matchedMedicine?->name,
                'sku'                   => $matchedMedicine?->sku,
                'match_score'           => $matchResult['score'],
                'quantity'              => max(1, $rawQty ?: 1),
                'uom'                   => $rawUom ?? ($matchedMedicine?->base_unit ?? 'Box'),
                'purchase_price'        => max(0.0, $rawPrice),
                'batch_number'          => $batchNumber !== null ? strtoupper($batchNumber) : null,
                'expired_date'          => $normalizedExp,
                'confidence'            => $itemConfidence,
                'field_confidences'     => [
                    'medicine_id'    => $matchedMedicine !== null
                        ? round(min($itemConfidence, (float) $matchResult['score']), 4)
                        : 0.0,
                    'batch_number'   => $batchNumber !== null ? $itemConfidence : 0.0,
                    'expired_date'   => $normalizedExp !== null ? $itemConfidence : 0.0,
                    'quantity'       => $rawQty > 0 ? $itemConfidence : 0.0,
                    'uom'            => $rawUom !== null ? $itemConfidence : round(min($itemConfidence, 0.75), 4),
                    'purchase_price' => $rawPrice > 0 ? $itemConfidence : 0.0,
                ],
                'candidates'            => $matchedMedicine === null ? $matchResult['candidates'] : [],
            ];
        }

        $invoiceNumber = $this->nullableString($rawAiData['invoice_number'] ?? null);
        $purchaseDate = $this->normalizeDate($rawAiData['purchase_date'] ?? null);
        $headerConfidence = $this->resolveConfidenceScore($rawAiData);

        return [
            'invoice_number'    => $invoiceNumber !== null ? strtoupper($invoiceNumber) : null,
            'supplier_name'     => $supplierName,
            'matched_supplier'  => $matchedSupplier,
            'purchase_date'     => $purchaseDate,
            'notes'             => $this->nullableString($rawAiData['notes'] ?? null),
            'field_confidences' => [
                'invoice_number' => $invoiceNumber !== null ? $headerConfidence : 0.0,
                'supplier_id'    => $matchedSupplier !== null
                    ? round(min($headerConfidence, (float) $matchedSupplier['match_score']), 4)
                    : 0.0,
                'purchase_date'  => $purchaseDate !== null ? $headerConfidence : 0.0,
            ],
            'items'             => $mappedItems,
        ];
    }

    private function determineAvailabilityStatus(int $sellableStock, int $requestedQty): string
    {
        if ($sellableStock <= 0) {
            return self::STATUS_OUT_OF_STOCK;
        }

        if ($sellableStock < $requestedQty) {
            return self::STATUS_LOW_STOCK;
        }

        return self::STATUS_AVAILABLE;
    }

    private function assertRequiredPayloadStructure(string $mode, array $payload): void
    {
        if (!isset($payload['items']) || !is_array($payload['items'])) {
            throw new InvalidArgumentException("Output AI untuk mode {$mode} tidak memiliki array 'items'.");
        }
    }

    private function resolveConfidenceScore(array $rawAiData): float
    {
        if (isset($rawAiData['confidence_score']) && is_numeric($rawAiData['confidence_score'])) {
            return $this->clampScore($rawAiData['confidence_score']);
        }

        $scores = collect($rawAiData['items'] ?? [])
            ->pluck('confidence')
            ->filter(fn ($v) => is_numeric($v))
            ->map(fn ($v) => $this->clampScore($v));

        return $scores->isNotEmpty() ? round((float) $scores->avg(), 4) : 0.0;
    }

    /**
     * Hitung akurasi kuantitatif per field antara output mentah AI dan data final terverifikasi.
     *
     * @return array{0: float, 1: array<string, float>}
     */
    private function evaluateAccuracy(array $rawAi, array $verified, string $mode): array
    {
        $headerFields = $mode === self::MODE_PRESCRIPTION_CHECK
            ? ['patient_name', 'doctor_name', 'prescription_date']
            : ['invoice_number', 'supplier_name', 'purchase_date'];

        $fieldAccuracies = [];
        foreach ($headerFields as $field) {
            $aiVal = mb_strtolower(trim((string) ($rawAi[$field] ?? '')));
            $finalVal = mb_strtolower(trim((string) ($verified[$field] ?? '')));
            $fieldAccuracies[$field] = $aiVal === $finalVal ? 1.0 : 0.0;
        }

        $aiItems = array_values((array) ($rawAi['items'] ?? []));
        $finalItems = array_values((array) ($verified['items'] ?? []));
        $maxCount = max(count($aiItems), count($finalItems));

        if ($maxCount > 0) {
            $itemFields = $mode === self::MODE_PRESCRIPTION_CHECK
                ? ['medicine_name', 'quantity', 'signa']
                : ['medicine_name', 'quantity', 'purchase_price', 'batch_number', 'expired_date'];

            foreach ($itemFields as $itemField) {
                $matches = 0;
                for ($i = 0; $i < $maxCount; $i++) {
                    $a = mb_strtolower(trim((string) ($aiItems[$i][$itemField] ?? '')));
                    $b = mb_strtolower(trim((string) ($finalItems[$i][$itemField] ?? '')));
                    if ($a === $b) {
                        $matches++;
                    }
                }
                $fieldAccuracies["items.{$itemField}"] = round($matches / $maxCount, 4);
            }
        }

        $overall = count($fieldAccuracies) > 0
            ? round(array_sum($fieldAccuracies) / count($fieldAccuracies), 4)
            : 0.0;

        return [$overall, $fieldAccuracies];
    }

    private function elapsedMs(int $startedAtNs): int
    {
        return (int) max(0, round((hrtime(true) - $startedAtNs) / 1_000_000));
    }

    private function clampScore(mixed $value): float
    {
        if (!is_numeric($value)) {
            return 0.0;
        }

        return round(max(0.0, min(1.0, (float) $value)), 4);
    }

    private function nullableString(mixed $value): ?string
    {
        if (!is_string($value)) {
            return null;
        }

        $trimmed = trim($value);
        if ($trimmed === '' || in_array(mb_strtolower($trimmed), ['null', 'undefined', 'none', 'n/a', 'na', '-'], true)) {
            return null;
        }

        return $trimmed;
    }

    /**
     * Cegah model menyalin nama dokter (kop/stempel dr./drg.) ke kolom nama pasien.
     */
    private function sanitizePatientName(?string $patientName, ?string $doctorName): ?string
    {
        if ($patientName === null) {
            return null;
        }

        // Nama pasien yang diawali gelar praktik dokter ("dr.", "drg.") mengindikasikan salah ambil dari kop/stempel.
        if (preg_match('/^\s*drg?\.\s+/iu', $patientName)) {
            return null;
        }

        if ($doctorName !== null) {
            $stripTitles = static function (string $name): string {
                $clean = preg_replace('/\b(drg?|drs|prof|sp\.[a-z0-9.]+|s\.ked|m\.kes)\b\.?/iu', ' ', $name);
                $clean = preg_replace('/[^a-z0-9]+/iu', '', (string) $clean);
                return mb_strtolower((string) $clean);
            };

            $normPatient = $stripTitles($patientName);
            $normDoctor = $stripTitles($doctorName);

            if ($normPatient !== '' && $normPatient === $normDoctor) {
                return null;
            }
        }

        return $patientName;
    }

    private function normalizeDate(mixed $value): ?string
    {
        $clean = $this->nullableString($value);
        if ($clean === null) {
            return null;
        }

        try {
            return Carbon::parse($clean)->toDateString();
        } catch (Throwable) {
            return null;
        }
    }

    private function recordAuditLog(string $moduleMode, string $action, string $description): void
    {
        if (class_exists(AuditLog::class) && auth()->check()) {
            AuditLog::record("ai_{$moduleMode}", $action, $description);
        }
    }
}
