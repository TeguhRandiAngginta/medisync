<?php

namespace App\Services;

use App\Models\Medicine;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class PosSymptomSearchService
{
    /**
     * Kamus gejala klinis lokal -> daftar zat aktif / nama obat utama.
     *
     * @var array<string, list<string>>
     */
    public const SYMPTOM_DICTIONARY = [
        'demam'   => ['Paracetamol', 'Ibuprofen'],
        'batuk'   => ['OBH', 'Ambroxol', 'Dextromethorphan'],
        'flu'     => ['Paracetamol', 'CTM', 'Pseudoephedrine'],
        'maag'    => ['Antasida', 'Omeprazole'],
        'alergi'  => ['Cetirizine', 'CTM'],
        'nyeri'   => ['Paracetamol', 'Asam Mefenamat', 'Ibuprofen'],
        'infeksi' => ['Amoxicillin', 'Cefixime'],
    ];

    /**
     * Sinonim keluhan awam pasien yang dipetakan ke kunci kamus utama.
     *
     * @var array<string, string>
     */
    private const SYMPTOM_ALIASES = [
        'panas'        => 'demam',
        'meriang'      => 'demam',
        'berdahak'     => 'batuk',
        'pilek'        => 'flu',
        'bersin'       => 'flu',
        'influenza'    => 'flu',
        'lambung'      => 'maag',
        'ulu hati'     => 'maag',
        'refluks'      => 'maag',
        'gerd'         => 'maag',
        'gatal'        => 'alergi',
        'biduran'      => 'alergi',
        'kaligata'     => 'alergi',
        'pusing'       => 'nyeri',
        'migrain'      => 'nyeri',
        'sakit kepala' => 'nyeri',
        'sakit gigi'   => 'nyeri',
        'pegal'        => 'nyeri',
        'radang'       => 'infeksi',
    ];

    /**
     * Rekomendasi alternatif nyata berbasis kamus lokal saat Ollama gagal/offline dan stok katalog kosong.
     *
     * @var array<string, list<array{name: string, active_ingredient: string, note: string}>>
     */
    private const SYMPTOM_ALTERNATIVES = [
        'demam' => [
            ['name' => 'Paracetamol 500 mg', 'active_ingredient' => 'Paracetamol', 'note' => 'Penurun panas dan pereda nyeri ringan; relatif aman untuk lambung.'],
            ['name' => 'Ibuprofen 400 mg', 'active_ingredient' => 'Ibuprofen', 'note' => 'Penurun demam dan antiinflamasi; diminum sesudah makan.'],
        ],
        'batuk' => [
            ['name' => 'OBH Sirup', 'active_ingredient' => 'Succus Liquiritiae, Ammonium Chloride', 'note' => 'Membantu mengencerkan dahak pada batuk berdahak.'],
            ['name' => 'Ambroxol 30 mg', 'active_ingredient' => 'Ambroxol HCl', 'note' => 'Mukolitik untuk membantu mengeluarkan dahak kental.'],
            ['name' => 'Dextromethorphan HBr', 'active_ingredient' => 'Dextromethorphan', 'note' => 'Meredakan batuk kering tanpa dahak.'],
        ],
        'flu' => [
            ['name' => 'Paracetamol + CTM', 'active_ingredient' => 'Paracetamol, Chlorpheniramine', 'note' => 'Meringankan demam, bersin, dan hidung meler; dapat menyebabkan kantuk.'],
            ['name' => 'Dekongestan Oral', 'active_ingredient' => 'Pseudoephedrine HCl', 'note' => 'Membantu melegakan hidung tersumbat.'],
        ],
        'maag' => [
            ['name' => 'Antasida Doen', 'active_ingredient' => 'Aluminium Hydroxide, Magnesium Hydroxide', 'note' => 'Menetralkan asam lambung dan meredakan nyeri ulu hati cepat.'],
            ['name' => 'Omeprazole 20 mg', 'active_ingredient' => 'Omeprazole', 'note' => 'Menekan produksi asam lambung; diminum sebelum makan.'],
        ],
        'alergi' => [
            ['name' => 'Cetirizine 10 mg', 'active_ingredient' => 'Cetirizine HCl', 'note' => 'Antihistamin untuk gatal atau biduran dengan efek kantuk minimal.'],
            ['name' => 'CTM 4 mg', 'active_ingredient' => 'Chlorpheniramine Maleate', 'note' => 'Meredakan reaksi alergi dan gatal; dapat menyebabkan kantuk.'],
        ],
        'nyeri' => [
            ['name' => 'Paracetamol 500 mg', 'active_ingredient' => 'Paracetamol', 'note' => 'Pereda nyeri kepala dan nyeri ringan yang aman bagi lambung.'],
            ['name' => 'Asam Mefenamat 500 mg', 'active_ingredient' => 'Asam Mefenamat', 'note' => 'Pereda nyeri sedang hingga sakit gigi; diminum sesudah makan.'],
            ['name' => 'Ibuprofen 400 mg', 'active_ingredient' => 'Ibuprofen', 'note' => 'Antiinflamasi pereda nyeri kepala/otot; diminum sesudah makan.'],
        ],
        'infeksi' => [
            ['name' => 'Amoxicillin 500 mg', 'active_ingredient' => 'Amoxicillin Trihydrate', 'note' => 'Antibiotik spektrum luas; wajib menggunakan resep dokter.'],
            ['name' => 'Cefixime 100 mg', 'active_ingredient' => 'Cefixime', 'note' => 'Antibiotik golongan sefalosporin; wajib menggunakan resep dokter.'],
        ],
    ];

    /**
     * Ekspansi sinonim farmakologi saat mencocokkan generic_name / name di database.
     *
     * @var array<string, list<string>>
     */
    private const INGREDIENT_SYNONYMS = [
        'ctm'      => ['CTM', 'Chlorpheniramine'],
        'antasida' => ['Antasida', 'Hydrotalcite', 'Magnesium Hydroxide', 'Aluminium Hydroxide'],
    ];

    /**
     * Ambil seluruh obat aktif beserta total stok layak jual FEFO (> min_sellable_days).
     */
    public function listCatalogMedicines(?string $query = null, ?int $limit = null): Collection
    {
        $sellableAfterDate = BatchStatusService::sellableAfterDate();
        $trimmed = trim((string) $query);

        $builder = Medicine::query()
            ->where('is_active', true)
            ->when($trimmed !== '', function ($q) use ($trimmed) {
                $escaped = addcslashes($trimmed, '%_\\');
                $q->where(function ($sub) use ($trimmed, $escaped) {
                    $this->orWhereLike($sub, 'name', "%{$escaped}%");
                    $this->orWhereLike($sub, 'sku', "%{$escaped}%");
                    $sub->orWhere('barcode', $trimmed);
                });
            })
            ->withSum(['batches as real_stock' => function ($q) use ($sellableAfterDate) {
                $q->where('stock_quantity', '>', 0)->whereDate('expired_date', '>', $sellableAfterDate);
            }], 'stock_quantity');

        if ($limit !== null) {
            $builder->limit($limit);
        }

        return $builder->get()
            ->map(function (Medicine $medicine) {
                $medicine->stock = (int) ($medicine->real_stock ?? 0);
                return $medicine;
            })
            ->values();
    }

    /**
     * Cari obat layak jual FEFO (> 30 hari) menggunakan Ollama teks lokal (qwen2.5:3b)
     * dengan fallback kamus gejala lokal untuk kalimat keluhan bebas.
     *
     * @return array<string, mixed>
     */
    public function searchBySymptoms(string $rawSymptoms): array
    {
        $symptoms = trim($rawSymptoms);
        $dict = $this->matchDictionary($symptoms);
        $ollamaResult = $this->tryResolveViaOllama($symptoms);

        if ($ollamaResult !== null && $ollamaResult['keywords'] !== []) {
            $source = 'ollama';
            $keywords = array_values(array_unique(array_merge($ollamaResult['keywords'], $dict['keywords'])));
            $alternatives = $ollamaResult['alternative_recommendations'] !== []
                ? $ollamaResult['alternative_recommendations']
                : $dict['alternatives'];
        } elseif ($dict['keywords'] !== []) {
            $source = 'local_dictionary';
            $keywords = $dict['keywords'];
            $alternatives = $dict['alternatives'];
        } else {
            $source = 'fallback';
            $keywords = [$symptoms];
            $alternatives = [];
        }

        $medicines = $this->querySellableMedicines(
            $keywords,
            includeCategoryAndSymptomFallback: $source === 'fallback',
            rawSymptoms: $symptoms
        );

        return [
            'source'                      => $source,
            'ai_analysis'                 => $keywords,
            'keywords'                    => $keywords,
            'alternative_recommendations' => $alternatives,
            'min_sellable_days'           => BatchStatusService::minSellableDays(),
            'medicines'                   => $medicines,
        ];
    }

    /**
     * @return array{keywords: list<string>, alternatives: list<array{name: string, active_ingredient: string, note: string}>}
     */
    public function matchDictionary(string $symptoms): array
    {
        $normalized = mb_strtolower(trim((string) preg_replace('/[^a-z0-9\s]+/iu', ' ', $symptoms)));
        $normalized = trim((string) preg_replace('/\s+/', ' ', $normalized));

        if ($normalized === '') {
            return ['keywords' => [], 'alternatives' => []];
        }

        $matchedGroups = [];

        foreach (array_keys(self::SYMPTOM_DICTIONARY) as $key) {
            if (preg_match('/\b' . preg_quote($key, '/') . '\b/iu', $normalized)) {
                $matchedGroups[$key] = true;
            }
        }

        foreach (self::SYMPTOM_ALIASES as $alias => $canonicalKey) {
            if (preg_match('/\b' . preg_quote($alias, '/') . '\b/iu', $normalized)) {
                $matchedGroups[$canonicalKey] = true;
            }
        }

        $keywords = [];
        $alternatives = [];
        $seenAlt = [];

        foreach (array_keys($matchedGroups) as $groupKey) {
            foreach (self::SYMPTOM_DICTIONARY[$groupKey] ?? [] as $drugTerm) {
                $keywords[] = $drugTerm;
            }
            foreach (self::SYMPTOM_ALTERNATIVES[$groupKey] ?? [] as $alt) {
                $altKey = mb_strtolower($alt['name']);
                if (!isset($seenAlt[$altKey])) {
                    $seenAlt[$altKey] = true;
                    $alternatives[] = $alt;
                }
            }
        }

        return [
            'keywords'     => array_values(array_unique($keywords)),
            'alternatives' => array_slice($alternatives, 0, 4),
        ];
    }

    /**
     * @return array{keywords: list<string>, alternative_recommendations: list<array{name: string, active_ingredient: string, note: string}>}|null
     */
    private function tryResolveViaOllama(string $symptoms): ?array
    {
        $baseUrl = $this->resolveValidatedBaseUrl();
        if ($baseUrl === null) {
            return null;
        }

        $model = trim((string) config('services.ollama.text_model', 'qwen2.5:3b'));

        try {
            $response = Http::connectTimeout(min(3, max(1, (int) config('services.ollama.connect_timeout', 3))))
                ->timeout(min(15, max(5, (int) config('services.ollama.timeout', 15))))
                ->acceptJson()
                ->asJson()
                ->post("{$baseUrl}/api/chat", [
                    'model'      => $model,
                    'stream'     => false,
                    'keep_alive' => '15m',
                    'format'     => $this->ollamaSymptomSchema(),
                    'options'    => [
                        'temperature' => 0.1,
                        'num_predict' => 250,
                    ],
                    'messages'   => [
                        [
                            'role'    => 'system',
                            'content' => implode(' ', [
                                'Anda adalah asisten farmasi klinis Indonesia untuk kasir apotek.',
                                'Dari keluhan pasien, kembalikan JSON dengan:',
                                '(1) keywords: 2-5 nama zat aktif atau nama obat standar yang umum di apotek Indonesia (JANGAN mengulang kata keluhan pasien);',
                                '(2) alternative_recommendations: 2-4 rekomendasi obat alternatif nyata berisi name, active_ingredient, dan note singkat untuk edukasi kasir.',
                                'Kembalikan HANYA JSON sesuai skema.',
                            ]),
                        ],
                        [
                            'role'    => 'user',
                            'content' => "Keluhan pasien: \"{$symptoms}\". Berikan keywords zat aktif/obat dan alternative_recommendations.",
                        ],
                    ],
                ]);

            if (!$response->successful()) {
                Log::warning('POS Smart Search Ollama non-2xx, fallback ke kamus lokal.', ['status' => $response->status()]);
                return null;
            }

            $content = $response->json('message.content');
            $cleaned = is_string($content) ? preg_replace('/^```(?:json)?\s*|\s*```$/i', '', trim($content)) : '';
            $decoded = json_decode((string) $cleaned, true);

            if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
                return null;
            }

            $keywords = [];
            foreach (array_slice((array) ($decoded['keywords'] ?? []), 0, 6) as $kw) {
                if (is_string($kw)) {
                    $clean = trim($kw);
                    if ($clean !== '' && mb_strlen($clean) <= 80) {
                        $keywords[] = $clean;
                    }
                }
            }

            $alternatives = [];
            foreach (array_slice((array) ($decoded['alternative_recommendations'] ?? []), 0, 4) as $alt) {
                if (!is_array($alt)) {
                    continue;
                }
                $name = trim((string) ($alt['name'] ?? ''));
                $ingredient = trim((string) ($alt['active_ingredient'] ?? ''));
                $note = trim((string) ($alt['note'] ?? ''));
                if ($name !== '' && $ingredient !== '') {
                    $alternatives[] = [
                        'name'              => mb_substr($name, 0, 100),
                        'active_ingredient' => mb_substr($ingredient, 0, 120),
                        'note'              => mb_substr($note, 0, 220),
                    ];
                }
            }

            return [
                'keywords'                    => array_values(array_unique($keywords)),
                'alternative_recommendations' => $alternatives,
            ];
        } catch (Throwable $e) {
            Log::warning('POS Smart Search Ollama gagal, fallback ke kamus lokal: ' . $e->getMessage());
            return null;
        }
    }

    private function ollamaSymptomSchema(): array
    {
        return [
            'type'                 => 'object',
            'additionalProperties' => false,
            'required'             => ['keywords', 'alternative_recommendations'],
            'properties'           => [
                'keywords' => [
                    'type'     => 'array',
                    'items'    => ['type' => 'string'],
                    'minItems' => 1,
                    'maxItems' => 6,
                ],
                'alternative_recommendations' => [
                    'type'     => 'array',
                    'maxItems' => 4,
                    'items'    => [
                        'type'                 => 'object',
                        'additionalProperties' => false,
                        'required'             => ['name', 'active_ingredient', 'note'],
                        'properties'           => [
                            'name'              => ['type' => 'string'],
                            'active_ingredient' => ['type' => 'string'],
                            'note'              => ['type' => 'string'],
                        ],
                    ],
                ],
            ],
        ];
    }

    private function resolveValidatedBaseUrl(): ?string
    {
        $baseUrl = rtrim((string) config('services.ollama.base_url', 'http://127.0.0.1:11434'), '/');
        $parsed = parse_url($baseUrl);

        if ($parsed === false || empty($parsed['scheme']) || empty($parsed['host'])) {
            return null;
        }

        if (!in_array(strtolower($parsed['scheme']), ['http', 'https'], true)) {
            return null;
        }

        $host = strtolower(trim($parsed['host'], '[]'));
        $allowedHosts = array_map(
            static fn (string $h) => strtolower(trim($h, '[]')),
            (array) config('services.ollama.allowed_hosts', ['127.0.0.1', 'localhost', '::1'])
        );

        return in_array($host, $allowedHosts, true) ? $baseUrl : null;
    }

    /**
     * Cari obat aktif yang cocok pada generic_name / name DAN memiliki stok batch FEFO layak jual (> 30 hari).
     *
     * @param  list<string>  $keywords
     * @return Collection<int, Medicine>
     */
    private function querySellableMedicines(
        array $keywords,
        bool $includeCategoryAndSymptomFallback,
        string $rawSymptoms
    ): Collection {
        $sellableAfterDate = BatchStatusService::sellableAfterDate();
        $expandedTerms = $this->expandSearchTerms($keywords);

        $sellableBatchScope = static function ($q) use ($sellableAfterDate) {
            $q->where('stock_quantity', '>', 0)
                ->whereDate('expired_date', '>', $sellableAfterDate);
        };

        return Medicine::query()
            ->where('is_active', true)
            ->whereHas('batches', $sellableBatchScope)
            ->where(function ($q) use ($expandedTerms, $includeCategoryAndSymptomFallback, $rawSymptoms) {
                foreach ($expandedTerms as $term) {
                    $escaped = addcslashes($term, '%_\\');
                    $this->orWhereLike($q, 'name', "%{$escaped}%");
                    $this->orWhereLike($q, 'generic_name', "%{$escaped}%");

                    if ($includeCategoryAndSymptomFallback) {
                        $q->orWhereHas('category', fn ($cat) => $this->whereLike($cat, 'name', "%{$escaped}%"));
                    }
                }

                if ($includeCategoryAndSymptomFallback && $rawSymptoms !== '') {
                    $escapedRaw = addcslashes($rawSymptoms, '%_\\');
                    $this->orWhereLike($q, 'name', "%{$escapedRaw}%");
                    $this->orWhereLike($q, 'generic_name', "%{$escapedRaw}%");
                    $q->orWhereHas('category', fn ($cat) => $this->whereLike($cat, 'name', "%{$escapedRaw}%"));
                }
            })
            ->withSum(['batches as real_stock' => $sellableBatchScope], 'stock_quantity')
            ->orderByDesc('real_stock')
            ->orderBy('name')
            ->limit(15)
            ->get()
            ->map(function (Medicine $medicine) {
                $medicine->stock = (int) ($medicine->real_stock ?? 0);
                return $medicine;
            })
            ->values();
    }

    /**
     * @param  list<string>  $keywords
     * @return list<string>
     */
    private function expandSearchTerms(array $keywords): array
    {
        $terms = [];
        foreach ($keywords as $kw) {
            $trimmed = trim($kw);
            if ($trimmed === '') {
                continue;
            }
            $terms[] = $trimmed;
            $lower = mb_strtolower($trimmed);
            foreach (self::INGREDIENT_SYNONYMS[$lower] ?? [] as $synonym) {
                $terms[] = $synonym;
            }
        }

        return array_values(array_unique($terms));
    }

    private function whereLike($query, string $column, string $pattern): void
    {
        if (DB::getDriverName() === 'pgsql') {
            $query->where($column, 'ilike', $pattern);
        } else {
            $query->whereRaw("LOWER({$column}) LIKE ?", [mb_strtolower($pattern)]);
        }
    }

    private function orWhereLike($query, string $column, string $pattern): void
    {
        if (DB::getDriverName() === 'pgsql') {
            $query->orWhere($column, 'ilike', $pattern);
        } else {
            $query->orWhereRaw("LOWER({$column}) LIKE ?", [mb_strtolower($pattern)]);
        }
    }
}
