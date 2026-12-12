<?php

namespace Tests\Feature;

use App\Models\AiDocumentExtraction;
use App\Models\Branch;
use App\Models\Medicine;
use App\Models\MedicineCategory;
use App\Models\ProductBatch;
use App\Models\Role;
use App\Models\Supplier;
use App\Models\User;
use App\Services\DocumentExtractionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class DocumentExtractionServiceTest extends TestCase
{
    use RefreshDatabase;

    private User $apoteker;
    private User $kasir;
    private MedicineCategory $category;

    protected function setUp(): void
    {
        parent::setUp();

        $branch = Branch::create(['code' => 'B01', 'name' => 'Pusat', 'address' => 'Langsa', 'phone' => '0812']);
        $roleApoteker = Role::create(['name' => 'Apoteker', 'slug' => 'apoteker', 'description' => 'Apoteker']);
        $roleKasir = Role::create(['name' => 'Kasir', 'slug' => 'kasir', 'description' => 'Kasir']);

        $this->apoteker = User::factory()->create([
            'role_id'   => $roleApoteker->id,
            'branch_id' => $branch->id,
            'is_active' => true,
        ]);

        $this->kasir = User::factory()->create([
            'role_id'   => $roleKasir->id,
            'branch_id' => $branch->id,
            'is_active' => true,
        ]);

        $this->category = MedicineCategory::create(['name' => 'Obat Keras', 'is_active' => true]);

        config([
            'medisync.min_sellable_days' => 30,
            'services.ollama.base_url'   => 'http://127.0.0.1:11434',
            'services.ollama.vision_model' => 'qwen2.5vl:7b',
        ]);
    }

    private function createMedicine(string $name, ?string $genericName = null, ?string $strength = null): Medicine
    {
        return Medicine::create([
            'medicine_category_id' => $this->category->id,
            'sku'                  => 'SKU-' . strtoupper(uniqid()),
            'name'                 => $name,
            'generic_name'         => $genericName,
            'dosage_strength'      => $strength,
            'base_unit'            => 'Tablet',
            'selling_price'        => 5000,
            'min_stock'            => 5,
            'is_active'            => true,
        ]);
    }

    private function addBatch(Medicine $medicine, int $qty, int $daysFromToday): ProductBatch
    {
        return ProductBatch::create([
            'medicine_id'    => $medicine->id,
            'batch_number'   => 'B-' . strtoupper(uniqid()),
            'stock_quantity' => $qty,
            'expired_date'   => Carbon::today()->addDays($daysFromToday)->toDateString(),
            'purchase_price' => 3000,
        ]);
    }

    public function test_prescription_check_evaluates_sellable_stock_statuses_and_generic_alternatives(): void
    {
        // 1. AVAILABLE: Amoxicillin 500mg punya 20 stok layak jual (> 30 hari)
        $amox = $this->createMedicine('Amoxicillin 500mg', 'Amoxicillin', '500mg');
        $this->addBatch($amox, 20, 120);

        // 2. LOW_STOCK: Panadol 500mg punya 4 layak jual + 10 hampir ED (<= 30 hari -> diabaikan!)
        $panadol = $this->createMedicine('Panadol 500mg', 'Paracetamol', '500mg');
        $this->addBatch($panadol, 4, 90);
        $this->addBatch($panadol, 10, 20); // tidak layak jual

        // Alternatif zat aktif Paracetamol yang layak jual
        $sanmol = $this->createMedicine('Sanmol 500mg', 'Paracetamol', '500mg');
        $this->addBatch($sanmol, 30, 180);

        // Alternatif Paracetamol yang hanya punya batch near-expired (tidak boleh direkomendasikan)
        $expiredAlt = $this->createMedicine('Biogesic 500mg', 'Paracetamol', '500mg');
        $this->addBatch($expiredAlt, 50, 15);

        // 3. OUT_OF_STOCK: Cataflam 50mg hanya punya batch expired/near-expired
        $cataflam = $this->createMedicine('Cataflam 50mg', 'Kalium Diklofenak', '50mg');
        $this->addBatch($cataflam, 12, 10);

        $kaflam = $this->createMedicine('Kaflam 50mg', 'Kalium Diklofenak', '50mg');
        $this->addBatch($kaflam, 15, 200);

        Http::fake([
            'http://127.0.0.1:11434/api/chat' => Http::response([
                'message' => [
                    'content' => json_encode([
                        'patient_name'      => 'Budi Santoso',
                        'doctor_name'       => 'dr. Ahmad',
                        'prescription_date' => '2026-12-06',
                        'notes'             => 'Diminum sesudah makan',
                        'confidence_score'  => 0.93,
                        'items'             => [
                            ['medicine_name' => 'Amoxicilin 500mg', 'dosage_strength' => '500mg', 'quantity' => 10, 'signa' => '3x1', 'confidence' => 0.95],
                            ['medicine_name' => 'Panadol 500mg', 'dosage_strength' => '500mg', 'quantity' => 10, 'signa' => '3x1', 'confidence' => 0.92],
                            ['medicine_name' => 'Cataflam 50mg', 'dosage_strength' => '50mg', 'quantity' => 5, 'signa' => '2x1', 'confidence' => 0.91],
                        ],
                    ]),
                ],
            ]),
        ]);

        $response = $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PRESCRIPTION_CHECK,
            'document_image' => UploadedFile::fake()->image('resep.jpg', 200, 200),
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.mode', 'prescription_check')
            ->assertJsonPath('data.min_sellable_days', 30)
            ->assertJsonPath('data.items.0.status', 'AVAILABLE')
            ->assertJsonPath('data.items.0.sellable_stock', 20)
            ->assertJsonPath('data.items.0.matched_medicine.id', $amox->id)
            ->assertJsonPath('data.items.1.status', 'LOW_STOCK')
            ->assertJsonPath('data.items.1.sellable_stock', 4)
            ->assertJsonPath('data.items.1.alternatives.0.medicine_id', $sanmol->id)
            ->assertJsonCount(1, 'data.items.1.alternatives')
            ->assertJsonPath('data.items.2.status', 'OUT_OF_STOCK')
            ->assertJsonPath('data.items.2.sellable_stock', 0)
            ->assertJsonPath('data.items.2.alternatives.0.medicine_id', $kaflam->id);

        // Pastikan JSON Schema ketat dikirim ke Ollama
        Http::assertSent(function ($request) {
            return $request->url() === 'http://127.0.0.1:11434/api/chat'
                && ($request['stream'] ?? null) === false
                && is_array($request['format'] ?? null)
                && ($request['format']['type'] ?? null) === 'object';
        });

        // Pastikan metrik tersimpan di tabel ai_document_extractions
        $extraction = AiDocumentExtraction::first();
        $this->assertNotNull($extraction);
        $this->assertSame('prescription_check', $extraction->mode);
        $this->assertSame('success', $extraction->status);
        $this->assertEquals(0.93, $extraction->confidence_score);
        $this->assertGreaterThanOrEqual(0, $extraction->processing_time_ms);
    }

    public function test_purchase_invoice_extracts_and_maps_supplier_and_medicines(): void
    {
        $supplier = Supplier::create([
            'code'      => 'SUP-KF',
            'name'      => 'PT Kimia Farma Trading',
            'phone'     => '081111',
            'is_active' => true,
        ]);

        $med = $this->createMedicine('Paracetamol 500mg', 'Paracetamol', '500mg');

        Http::fake([
            'http://127.0.0.1:11434/api/chat' => Http::response([
                'message' => [
                    'content' => json_encode([
                        'invoice_number'   => 'inv-pbf-2026-01',
                        'supplier_name'    => 'PT Kimia Farma Tradng',
                        'purchase_date'    => '2026-12-06',
                        'notes'            => null,
                        'confidence_score' => 0.89,
                        'items'            => [
                            [
                                'medicine_name'  => 'Paracetamol 500mg',
                                'quantity'       => 50,
                                'uom'            => 'Box',
                                'purchase_price' => 12500,
                                'batch_number'   => 'bch-998',
                                'expired_date'   => '2028-06-30',
                                'confidence'     => 0.89,
                            ],
                        ],
                    ]),
                ],
            ]),
        ]);

        $response = $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PURCHASE_INVOICE,
            'document_image' => UploadedFile::fake()->image('faktur.png', 200, 200),
        ]);

        $response->assertOk()
            ->assertJsonPath('data.invoice_number', 'INV-PBF-2026-01')
            ->assertJsonPath('data.matched_supplier.id', $supplier->id)
            ->assertJsonPath('data.field_confidences.invoice_number', 0.89)
            ->assertJsonPath('data.items.0.medicine_id', $med->id)
            ->assertJsonPath('data.items.0.batch_number', 'BCH-998')
            ->assertJsonPath('data.items.0.expired_date', '2028-06-30')
            ->assertJsonPath('data.items.0.purchase_price', 12500)
            ->assertJsonPath('data.items.0.field_confidences.batch_number', 0.89);

        // Verifikasi Human-in-the-Loop menghitung accuracy_score
        $extractionId = $response->json('data.extraction_id');

        $verifyResponse = $this->actingAs($this->apoteker)->postJson(route('api.ai.verify', $extractionId), [
            'final_verified_json' => [
                'invoice_number' => 'inv-pbf-2026-01',
                'supplier_name'  => 'PT Kimia Farma Trading', // dikoreksi user
                'purchase_date'  => '2026-12-06',
                'items'          => [
                    [
                        'medicine_name'  => 'Paracetamol 500mg',
                        'quantity'       => 50,
                        'purchase_price' => 12500,
                        'batch_number'   => 'bch-998',
                        'expired_date'   => '2028-06-30',
                    ],
                ],
            ],
        ]);

        $verifyResponse->assertOk()
            ->assertJsonPath('data.status', 'verified')
            ->assertJsonPath('data.field_accuracies.invoice_number', 1)
            ->assertJsonPath('data.field_accuracies.supplier_name', 0);

        $this->assertEquals(0.875, $verifyResponse->json('data.accuracy_score'));
    }

    public function test_identical_image_is_served_from_cache_and_force_refresh_bypasses_it(): void
    {
        $med = $this->createMedicine('Amoxicillin 500mg', 'Amoxicillin', '500mg');
        $this->addBatch($med, 20, 120);

        Http::fake([
            'http://127.0.0.1:11434/api/chat' => Http::response([
                'message' => ['content' => json_encode([
                    'patient_name' => 'A', 'doctor_name' => 'B', 'prescription_date' => '2026-12-06',
                    'notes' => null, 'confidence_score' => 0.9,
                    'items' => [['medicine_name' => 'Amoxicillin 500mg', 'dosage_strength' => '500mg', 'quantity' => 5, 'signa' => '3x1', 'confidence' => 0.9]],
                ])],
            ]),
        ]);

        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
        $send = fn (array $extra = []) => $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), array_merge([
            'mode'           => DocumentExtractionService::MODE_PRESCRIPTION_CHECK,
            'document_image' => UploadedFile::fake()->createWithContent('resep.png', $png),
        ], $extra));

        $send()->assertOk()->assertJsonPath('data.from_cache', false);
        $send()->assertOk()->assertJsonPath('data.from_cache', true)->assertJsonPath('data.items.0.status', 'AVAILABLE');
        Http::assertSentCount(1);

        $send(['force_refresh' => 1])->assertOk()->assertJsonPath('data.from_cache', false);
        Http::assertSentCount(2);

        $this->assertSame(1, AiDocumentExtraction::where('from_cache', true)->count());
    }

    public function test_prescription_check_uses_1536px_and_prevents_copying_doctor_name_to_patient(): void
    {
        $amox = $this->createMedicine('Amoxicillin 500mg', 'Amoxicillin', '500mg');
        $this->addBatch($amox, 15, 120);

        $sentImageDims = null;
        $sentSystemPrompt = '';

        Http::fake(function ($request) use (&$sentImageDims, &$sentSystemPrompt) {
            $sentSystemPrompt = (string) ($request['messages'][0]['content'] ?? '');
            $b64 = $request['messages'][1]['images'][0] ?? '';
            if ($b64 !== '') {
                $info = getimagesizefromstring(base64_decode($b64));
                $sentImageDims = $info ? [$info[0], $info[1]] : null;
            }

            return Http::response([
                'message' => [
                    'content' => json_encode([
                        'patient_name'      => 'dr. Hendra Wijaya', // salah salin dari kop dokter
                        'doctor_name'       => 'dr. Hendra Wijaya, Sp.PD',
                        'prescription_date' => '2026-12-07',
                        'notes'             => null,
                        'confidence_score'  => 0.91,
                        'items'             => [
                            ['medicine_name' => 'Amoxicillin 500mg', 'dosage_strength' => '500mg', 'quantity' => 10, 'signa' => '3x1', 'confidence' => 0.91],
                        ],
                    ]),
                ],
            ]);
        });

        $response = $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PRESCRIPTION_CHECK,
            'document_image' => UploadedFile::fake()->image('resep-besar.jpg', 2000, 1000),
        ]);

        $response->assertOk()
            ->assertJsonPath('data.doctor_name', 'dr. Hendra Wijaya, Sp.PD')
            ->assertJsonPath('data.patient_name', null)
            ->assertJsonPath('data.field_confidences.patient_name', 0);

        $this->assertSame([1536, 768], $sentImageDims);
        $this->assertStringContainsString('kop', mb_strtolower($sentSystemPrompt));
        $this->assertStringContainsString('dilarang keras menyalin nama dokter', mb_strtolower($sentSystemPrompt));
    }

    public function test_kasir_cannot_access_purchase_invoice_mode(): void
    {
        $response = $this->actingAs($this->kasir)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PURCHASE_INVOICE,
            'document_image' => UploadedFile::fake()->image('faktur.jpg', 100, 100),
        ]);

        $response->assertForbidden();
    }

    public function test_ssrf_guard_blocks_non_local_ollama_host(): void
    {
        config(['services.ollama.base_url' => 'http://169.254.169.254']);

        $response = $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PRESCRIPTION_CHECK,
            'document_image' => UploadedFile::fake()->image('resep.jpg', 100, 100),
        ]);

        $response->assertStatus(502);
        $this->assertDatabaseHas('ai_document_extractions', [
            'mode'   => 'prescription_check',
            'status' => 'failed',
        ]);
    }
}
