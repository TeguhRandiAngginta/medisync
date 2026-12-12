<?php

namespace App\Services;

use App\Models\Medicine;
use App\Models\ProductBatch;
use App\Models\Sale;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class ReportAiInsightService
{
    /**
     * Kumpulkan metrik pembukuan periode aktif & hasilkan 3-4 rekomendasi bisnis via Ollama teks lokal.
     *
     * @return array<string, mixed>
     */
    public function analyzePeriod(string $startDate, string $endDate): array
    {
        $metrics = $this->collectMetrics($startDate, $endDate);
        $model = trim((string) config('services.ollama.text_model', 'qwen2.5:3b'));
        $baseUrl = $this->resolveValidatedBaseUrl();

        $startedAt = hrtime(true);

        try {
            $response = Http::connectTimeout(max(1, (int) config('services.ollama.connect_timeout', 5)))
                ->timeout(max(10, (int) config('services.ollama.timeout', 60)))
                ->acceptJson()
                ->asJson()
                ->post("{$baseUrl}/api/chat", [
                    'model'      => $model,
                    'stream'     => false,
                    'keep_alive' => '15m',
                    'format'     => $this->responseSchema(),
                    'options'    => [
                        'temperature' => 0.2,
                        'num_predict' => 350,
                    ],
                    'messages'   => [
                        [
                            'role'    => 'system',
                            'content' => 'Anda adalah konsultan bisnis apotek (farmasi ritel Indonesia). Berikan analisis ringkas, objektif, dan 3 hingga 4 rekomendasi aksi konkret berbasis data pembukuan serta risiko stok/FEFO dalam Bahasa Indonesia. Kembalikan HANYA JSON sesuai skema.',
                        ],
                        [
                            'role'    => 'user',
                            'content' => $this->buildPrompt($startDate, $endDate, $metrics),
                        ],
                    ],
                ]);
        } catch (Throwable $e) {
            Log::warning('Report AI Insight gagal terhubung ke Ollama', [
                'model' => $model,
                'error' => $e->getMessage(),
            ]);
            throw new RuntimeException('Layanan AI lokal (Ollama) tidak dapat dijangkau. Pastikan server Ollama aktif.');
        }

        if (!$response->successful()) {
            Log::warning('Report AI Insight non-2xx dari Ollama', [
                'status' => $response->status(),
                'model'  => $model,
            ]);
            throw new RuntimeException("Layanan AI lokal mengembalikan status error ({$response->status()}).");
        }

        $content = $response->json('message.content');
        $cleaned = is_string($content) ? preg_replace('/^```(?:json)?\s*|\s*```$/i', '', trim($content)) : '';
        $decoded = json_decode((string) $cleaned, true);

        if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
            throw new RuntimeException('Respons Analisis AI tidak sesuai format JSON yang diharapkan.');
        }

        $recommendations = array_values(array_slice(
            array_filter(
                array_map(
                    static fn ($item) => is_string($item) ? trim($item) : '',
                    (array) ($decoded['recommendations'] ?? [])
                ),
                static fn (string $text) => $text !== ''
            ),
            0,
            4
        ));

        $summary = is_string($decoded['summary'] ?? null) ? trim($decoded['summary']) : '';
        if ($summary === '' || count($recommendations) === 0) {
            throw new RuntimeException('Hasil Analisis AI kosong. Silakan coba ulangi analisis.');
        }

        $riskAlert = is_string($decoded['risk_alert'] ?? null) && trim($decoded['risk_alert']) !== ''
            ? trim($decoded['risk_alert'])
            : null;

        return [
            'summary'            => $summary,
            'recommendations'    => $recommendations,
            'risk_alert'         => $riskAlert,
            'metrics'            => $metrics,
            'model_name'         => $model,
            'processing_time_ms' => (int) max(0, round((hrtime(true) - $startedAt) / 1_000_000)),
        ];
    }

    /**
     * @return array<string, int|float>
     */
    public function collectMetrics(string $startDate, string $endDate): array
    {
        $rangeSales = fn () => Sale::whereBetween('sale_date', [$startDate . ' 00:00:00', $endDate . ' 23:59:59']);

        $omzet = (float) $rangeSales()->sum('total_amount');
        $totalTransactions = (int) $rangeSales()->count();
        $hpp = 0.0;

        $rangeSales()->with('details.medicine')->chunkById(500, function ($chunk) use (&$hpp) {
            foreach ($chunk as $sale) {
                foreach ($sale->details as $detail) {
                    $unitCost = $detail->purchase_price > 0
                        ? (float) $detail->purchase_price
                        : (float) ($detail->medicine->purchase_price ?? 0);
                    $hpp += $detail->quantity * $unitCost;
                }
            }
        });

        $netProfit = $omzet - $hpp;
        $marginPct = $omzet > 0 ? round(($netProfit / $omzet) * 100, 2) : 0.0;
        $lowStockCount = (int) Medicine::lowStock()->count();

        $warningLimit = Carbon::today()->addDays((int) config('medisync.warning_days', 90))->toDateString();
        $criticalBatches = ProductBatch::query()
            ->where('stock_quantity', '>', 0)
            ->whereDate('expired_date', '<=', $warningLimit)
            ->get(['stock_quantity', 'purchase_price']);

        $criticalBatchesCount = $criticalBatches->count();
        $criticalBatchesValue = (float) $criticalBatches->sum(
            fn (ProductBatch $b) => (int) $b->stock_quantity * (float) ($b->purchase_price ?? 0)
        );

        return [
            'omzet'                  => round($omzet, 2),
            'hpp'                    => round($hpp, 2),
            'laba_bersih'            => round($netProfit, 2),
            'margin_pct'             => $marginPct,
            'total_transaksi'        => $totalTransactions,
            'low_stock_count'        => $lowStockCount,
            'critical_batches_count' => $criticalBatchesCount,
            'critical_batches_value' => round($criticalBatchesValue, 2),
        ];
    }

    private function buildPrompt(string $startDate, string $endDate, array $m): string
    {
        $fmt = static fn (float $n): string => 'Rp ' . number_format($n, 0, ',', '.');

        return implode("\n", [
            "Periode Laporan: {$startDate} s.d. {$endDate}",
            '- Omzet Penjualan: ' . $fmt((float) $m['omzet']),
            '- Total HPP (Modal): ' . $fmt((float) $m['hpp']),
            '- Laba Bersih: ' . $fmt((float) $m['laba_bersih']) . " (Margin: {$m['margin_pct']}%)",
            "- Total Transaksi: {$m['total_transaksi']} transaksi",
            "- Jumlah Obat Stok Menipis: {$m['low_stock_count']} item",
            "- Batch Kritis/Mendekati ED (<= 90 hari): {$m['critical_batches_count']} batch dengan estimasi nilai " . $fmt((float) $m['critical_batches_value']),
            'Berikan ringkasan performa (summary), 3-4 rekomendasi bisnis konkret (recommendations), dan peringatan risiko utama bila ada (risk_alert).',
        ]);
    }

    private function responseSchema(): array
    {
        return [
            'type'                 => 'object',
            'additionalProperties' => false,
            'required'             => ['summary', 'recommendations', 'risk_alert'],
            'properties'           => [
                'summary'         => ['type' => 'string'],
                'recommendations' => [
                    'type'     => 'array',
                    'items'    => ['type' => 'string'],
                    'minItems' => 3,
                    'maxItems' => 4,
                ],
                'risk_alert'      => ['type' => ['string', 'null']],
            ],
        ];
    }

    private function resolveValidatedBaseUrl(): string
    {
        $baseUrl = rtrim((string) config('services.ollama.base_url', 'http://127.0.0.1:11434'), '/');
        $parsed = parse_url($baseUrl);

        if ($parsed === false || empty($parsed['scheme']) || empty($parsed['host'])) {
            throw new RuntimeException('Konfigurasi OLLAMA_BASE_URL tidak valid.');
        }

        if (!in_array(strtolower($parsed['scheme']), ['http', 'https'], true)) {
            throw new RuntimeException('Skema OLLAMA_BASE_URL harus http atau https.');
        }

        $host = strtolower(trim($parsed['host'], '[]'));
        $allowedHosts = array_map(
            static fn (string $h) => strtolower(trim($h, '[]')),
            (array) config('services.ollama.allowed_hosts', ['127.0.0.1', 'localhost', '::1'])
        );

        if (!in_array($host, $allowedHosts, true)) {
            throw new RuntimeException('Host OLLAMA_BASE_URL ditolak oleh kebijakan keamanan (SSRF guard).');
        }

        return $baseUrl;
    }
}
