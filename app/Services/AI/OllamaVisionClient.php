<?php

namespace App\Services\AI;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;
use RuntimeException;

class OllamaVisionClient
{
    private const ALLOWED_MIME_TYPES = [
        'image/jpeg',
        'image/png',
        'image/webp',
    ];

    /**
     * Validasi payload gambar (MIME allowlist, ukuran maks, base64 & magic bytes).
     *
     * @return array{base64: string, mime_type: string, size_bytes: int}
     */
    public function validateAndNormalizeImage(string $rawBase64, string $mimeType): array
    {
        $normalizedMime = strtolower(trim($mimeType));
        if (!in_array($normalizedMime, self::ALLOWED_MIME_TYPES, true)) {
            throw new InvalidArgumentException('Format gambar tidak diizinkan. Gunakan JPG, PNG, atau WEBP.');
        }

        $cleanBase64 = preg_replace('#^data:image/[a-z0-9.+-]+;base64,#i', '', trim($rawBase64));
        $cleanBase64 = preg_replace('/\s+/', '', (string) $cleanBase64);

        if ($cleanBase64 === '') {
            throw new InvalidArgumentException('Payload gambar base64 kosong.');
        }

        $binary = base64_decode($cleanBase64, true);
        if ($binary === false) {
            throw new InvalidArgumentException('Payload base64 gambar tidak valid.');
        }

        $sizeBytes = strlen($binary);
        $maxBytes = (int) config('services.ollama.max_image_bytes', 5 * 1024 * 1024);
        if ($sizeBytes <= 0 || $sizeBytes > $maxBytes) {
            throw new InvalidArgumentException('Ukuran gambar melebihi batas maksimum yang diizinkan.');
        }

        $imageInfo = @getimagesizefromstring($binary);
        if ($imageInfo === false || !in_array($imageInfo['mime'] ?? '', self::ALLOWED_MIME_TYPES, true)) {
            throw new InvalidArgumentException('Isi berkas bukan gambar JPG, PNG, atau WEBP yang valid.');
        }

        return [
            'base64'     => $cleanBase64,
            'mime_type'  => $imageInfo['mime'],
            'size_bytes' => $sizeBytes,
        ];
    }

    /**
     * Kirim gambar ke Ollama Vision API lokal (/api/chat) dengan JSON Schema ketat.
     *
     * @return array{data: array<string, mixed>, model: string}
     */
    public function extractStructured(
        string $cleanBase64,
        string $systemPrompt,
        string $userPrompt,
        array $jsonSchema,
        ?string $model = null
    ): array {
        $baseUrl = $this->resolveValidatedBaseUrl();
        $targetModel = trim((string) ($model ?: config('services.ollama.vision_model', 'qwen2.5vl:7b')));

        if ($targetModel === '' || !preg_match('/^[a-zA-Z0-9._:\/-]+$/', $targetModel)) {
            throw new InvalidArgumentException('Nama model Ollama tidak valid.');
        }

        $endpoint = "{$baseUrl}/api/chat";
        $timeout = max(5, (int) config('services.ollama.timeout', 60));
        $connectTimeout = max(1, (int) config('services.ollama.connect_timeout', 5));

        try {
            $response = Http::connectTimeout($connectTimeout)
                ->timeout($timeout)
                ->acceptJson()
                ->asJson()
                ->post($endpoint, [
                    'model'    => $targetModel,
                    'stream'   => false,
                    'keep_alive' => (string) config('services.ollama.keep_alive', '30m'),
                    'format'   => $jsonSchema,
                    'options'  => [
                        'temperature' => 0,
                        'num_predict' => max(64, (int) config('services.ollama.num_predict', 512)),
                    ],
                    'messages' => [
                        [
                            'role'    => 'system',
                            'content' => $systemPrompt,
                        ],
                        [
                            'role'    => 'user',
                            'content' => $userPrompt,
                            'images'  => [$cleanBase64],
                        ],
                    ],
                ]);
        } catch (\Throwable $e) {
            Log::error('Ollama Vision connection failed', [
                'model' => $targetModel,
                'error' => $this->sanitizeError($e->getMessage()),
            ]);
            throw new RuntimeException('Layanan AI lokal (Ollama) tidak dapat dijangkau.');
        }

        if (!$response->successful()) {
            Log::warning('Ollama Vision API non-2xx response', [
                'status' => $response->status(),
                'model'  => $targetModel,
            ]);
            throw new RuntimeException("Layanan AI lokal mengembalikan status error ({$response->status()}).");
        }

        $content = $response->json('message.content');
        if (!is_string($content) || trim($content) === '') {
            throw new RuntimeException('Respons Ollama tidak memuat konten JSON.');
        }

        $cleaned = preg_replace('/^```(?:json)?\s*|\s*```$/i', '', trim($content));
        $decoded = json_decode((string) $cleaned, true);

        if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
            throw new RuntimeException('Output Ollama bukan JSON yang valid sesuai skema.');
        }

        return [
            'data'  => $decoded,
            'model' => $targetModel,
        ];
    }

    /**
     * Proteksi SSRF: hanya izinkan endpoint Ollama pada host lokal / allowlist.
     */
    private function resolveValidatedBaseUrl(): string
    {
        $baseUrl = rtrim((string) config('services.ollama.base_url', 'http://127.0.0.1:11434'), '/');
        $parsed = parse_url($baseUrl);

        if ($parsed === false || empty($parsed['scheme']) || empty($parsed['host'])) {
            throw new RuntimeException('Konfigurasi OLLAMA_BASE_URL tidak valid.');
        }

        $scheme = strtolower($parsed['scheme']);
        if (!in_array($scheme, ['http', 'https'], true)) {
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

    private function sanitizeError(string $message): string
    {
        return preg_replace('/(Bearer\s+|api[_-]?key[=:]\s*)[^\s"\']+/i', '$1[REDACTED]', $message) ?? 'Connection error';
    }
}
