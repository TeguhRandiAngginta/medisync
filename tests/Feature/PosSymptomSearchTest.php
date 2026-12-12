<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Medicine;
use App\Models\MedicineCategory;
use App\Models\ProductBatch;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PosSymptomSearchTest extends TestCase
{
    use RefreshDatabase;

    private User $kasir;
    private MedicineCategory $category;

    protected function setUp(): void
    {
        parent::setUp();

        $branch = Branch::create(['code' => 'B01', 'name' => 'Pusat', 'address' => 'Langsa', 'phone' => '0812']);
        $roleKasir = Role::create(['name' => 'Kasir', 'slug' => 'kasir', 'description' => 'Kasir']);

        $this->kasir = User::factory()->create([
            'role_id'   => $roleKasir->id,
            'branch_id' => $branch->id,
            'is_active' => true,
        ]);

        $this->category = MedicineCategory::create(['name' => 'Obat Umum', 'is_active' => true]);
        config([
            'medisync.min_sellable_days' => 30,
            'services.ollama.base_url'   => 'http://127.0.0.1:11434',
            'services.ollama.text_model' => 'qwen2.5:3b',
        ]);
    }

    private function createMedicineWithBatch(string $name, string $genericName, int $qty, int $daysFromToday): Medicine
    {
        $med = Medicine::create([
            'medicine_category_id' => $this->category->id,
            'sku'                  => 'SKU-' . strtoupper(uniqid()),
            'name'                 => $name,
            'generic_name'         => $genericName,
            'base_unit'            => 'Strip',
            'selling_price'        => 8000,
            'min_stock'            => 5,
            'is_active'            => true,
        ]);

        ProductBatch::create([
            'medicine_id'    => $med->id,
            'batch_number'   => 'BCH-' . strtoupper(uniqid()),
            'stock_quantity' => $qty,
            'expired_date'   => Carbon::today()->addDays($daysFromToday)->toDateString(),
            'purchase_price' => 5000,
        ]);

        return $med;
    }

    public function test_ollama_text_model_handles_free_text_symptoms_and_returns_alternatives_when_empty(): void
    {
        Http::fake([
            'http://127.0.0.1:11434/api/chat' => Http::response([
                'message' => [
                    'content' => json_encode([
                        'keywords' => ['Sumatriptan', 'Ergotamine'],
                        'alternative_recommendations' => [
                            [
                                'name'              => 'Bodrex Migra',
                                'active_ingredient' => 'Paracetamol, Propyphenazone, Caffeine',
                                'note'              => 'Meredakan nyeri kepala sebelah (migrain); diminum sesudah makan.',
                            ],
                            [
                                'name'              => 'Ibuprofen 400 mg',
                                'active_ingredient' => 'Ibuprofen',
                                'note'              => 'Antiinflamasi pereda nyeri kepala sedang.',
                            ],
                        ],
                    ]),
                ],
            ]),
        ]);

        $res = $this->actingAs($this->kasir)
            ->postJson(route('api.pos.smart-search'), ['symptoms' => 'saya mengalami sakit kepala migrain berat'])
            ->assertOk()
            ->assertJsonPath('source', 'ollama')
            ->assertJsonPath('medicines', [])
            ->assertJsonCount(2, 'alternative_recommendations')
            ->assertJsonPath('alternative_recommendations.0.name', 'Bodrex Migra')
            ->assertJsonPath('alternative_recommendations.0.active_ingredient', 'Paracetamol, Propyphenazone, Caffeine');

        Http::assertSent(function ($request) {
            return $request->url() === 'http://127.0.0.1:11434/api/chat'
                && ($request['model'] ?? null) === 'qwen2.5:3b'
                && ($request['options']['temperature'] ?? null) == 0.1
                && ($request['options']['num_predict'] ?? null) === 250;
        });
    }

    public function test_local_symptom_dictionary_fallback_matches_fefo_stock_and_alternatives_when_ollama_fails(): void
    {
        $pct = $this->createMedicineWithBatch('Sanmol 500 mg', 'Paracetamol', 25, 180);
        $obh = $this->createMedicineWithBatch('OBH Combi 100 ml', 'Succus Liquiritiae', 12, 150);
        $ctm = $this->createMedicineWithBatch('Alleron 4 mg', 'Chlorpheniramine Maleate', 30, 200);
        $omp = $this->createMedicineWithBatch('Omeprazole 20 mg', 'Omeprazole', 18, 120);
        $ctz = $this->createMedicineWithBatch('Incidal OD', 'Cetirizine Hydrochloride', 20, 240);
        $asm = $this->createMedicineWithBatch('Ponstan 500 mg', 'Asam Mefenamat', 15, 210);
        $amx = $this->createMedicineWithBatch('Amoxsan 500 mg', 'Amoxicillin Trihydrate', 40, 300);

        // Batch <= 30 hari WAJIB diblokir dari rekomendasi POS
        $blockedIbuprofen = $this->createMedicineWithBatch('Proris Ibuprofen', 'Ibuprofen', 50, 25);

        Http::fake(['*' => Http::response(['error' => 'service unavailable'], 503)]);

        $cases = [
            'demam tinggi'    => [$pct->id],
            'batuk berdahak'  => [$obh->id],
            'flu berat'       => [$pct->id, $ctm->id],
            'sakit maag'      => [$omp->id],
            'alergi debu'     => [$ctz->id, $ctm->id],
            'nyeri gigi'      => [$pct->id, $asm->id],
            'infeksi bakteri' => [$amx->id],
        ];

        foreach ($cases as $symptom => $expectedIds) {
            $res = $this->actingAs($this->kasir)
                ->postJson(route('api.pos.smart-search'), ['symptoms' => $symptom])
                ->assertOk()
                ->assertJsonPath('source', 'local_dictionary');

            $returnedIds = collect($res->json('medicines'))->pluck('id')->all();

            foreach ($expectedIds as $expectedId) {
                $this->assertContains($expectedId, $returnedIds, "Gejala '{$symptom}' harus menemukan obat #{$expectedId}.");
            }
            $this->assertNotContains($blockedIbuprofen->id, $returnedIds, 'Batch <= 30 hari tidak boleh muncul di Cari Gejala POS.');
            $this->assertNotEmpty($res->json('alternative_recommendations'));
        }
    }

    public function test_word_boundary_prevents_refluks_from_falsely_matching_flu(): void
    {
        $omp = $this->createMedicineWithBatch('Omeprazole 20 mg', 'Omeprazole', 15, 120);
        $pseudo = $this->createMedicineWithBatch('Tremenza', 'Pseudoephedrine HCl', 15, 120);

        Http::fake(['*' => Http::response(['error' => 'offline'], 503)]);

        $res = $this->actingAs($this->kasir)
            ->postJson(route('api.pos.smart-search'), ['symptoms' => 'refluks asam'])
            ->assertOk();

        $returnedIds = collect($res->json('medicines'))->pluck('id')->all();
        $this->assertContains($omp->id, $returnedIds);
        $this->assertNotContains($pseudo->id, $returnedIds);
    }
}
