<?php

namespace Tests\Feature;

use App\Models\AiDocumentExtraction;
use App\Models\Branch;
use App\Models\Medicine;
use App\Models\MedicineCategory;
use App\Models\Prescription;
use App\Models\PrescriptionItem;
use App\Models\Role;
use App\Models\Supplier;
use App\Models\SupplierType;
use App\Models\User;
use App\Services\DocumentExtractionService;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Mockery;
use Tests\TestCase;

class SecurityAuditFixesTest extends TestCase
{
    use RefreshDatabase;

    private User $apoteker;
    private User $kasir;
    private Medicine $medicine;
    private Supplier $supplier;

    protected function setUp(): void
    {
        parent::setUp();

        $roleApoteker = Role::create(['name' => 'Apoteker', 'slug' => 'apoteker', 'description' => 'Apoteker']);
        $roleKasir = Role::create(['name' => 'Kasir', 'slug' => 'kasir', 'description' => 'Kasir']);
        $branch = Branch::create(['code' => 'CBG-01', 'name' => 'Cabang', 'address' => 'Jl. A', 'phone' => '0812']);

        $this->apoteker = User::factory()->create([
            'role_id' => $roleApoteker->id,
            'branch_id' => $branch->id,
            'is_active' => true,
            'email' => 'apoteker-secret@medisync.test',
        ]);
        $this->kasir = User::factory()->create([
            'role_id' => $roleKasir->id,
            'branch_id' => $branch->id,
            'is_active' => true,
        ]);

        $category = MedicineCategory::create(['name' => 'Obat Bebas', 'is_active' => true]);
        $type = SupplierType::create(['name' => 'PBF', 'prefix_code' => 'PBF']);
        $this->supplier = Supplier::create([
            'supplier_type_id' => $type->id,
            'code' => 'SUP-1',
            'name' => 'PBF Utama',
            'is_active' => true,
        ]);
        $this->medicine = Medicine::create([
            'medicine_category_id' => $category->id,
            'name' => 'Paracetamol 500mg',
            'sku' => 'MED-PCT',
            'base_unit' => 'Tablet',
            'selling_price' => 10000,
            'min_stock' => 5,
            'is_active' => true,
        ]);
    }

    /** H1: scan-invoice ber-throttle dan memvalidasi MIME type. */
    public function test_h1_scan_invoice_has_throttle_and_rejects_invalid_mime(): void
    {
        $route = Route::getRoutes()->getByName('api.purchases.scan');
        $this->assertNotNull($route);
        $this->assertContains('throttle:10,1', $route->gatherMiddleware());

        $this->actingAs($this->apoteker)
            ->postJson(route('api.purchases.scan'), [
                'invoice_image' => 'dGVzdA==',
                'mime_type' => 'text/html',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['mime_type']);
    }

    /** M1: Kasir dilarang mengakses edit & update resep. */
    public function test_m1_kasir_cannot_edit_or_update_prescription(): void
    {
        $prescription = Prescription::create([
            'prescription_number' => 'RSP-SEC-001',
            'patient_name' => 'Pasien A',
            'doctor_name' => 'dr. B',
            'prescription_date' => now()->toDateString(),
            'status' => 'DRAFT',
            'user_id' => $this->apoteker->id,
        ]);
        PrescriptionItem::create([
            'prescription_id' => $prescription->id,
            'medicine_id' => $this->medicine->id,
            'quantity' => 2,
            'signa' => '2x1',
        ]);

        $this->actingAs($this->kasir)
            ->get(route('prescriptions.edit', $prescription))
            ->assertForbidden();

        $this->actingAs($this->kasir)
            ->put(route('prescriptions.update', $prescription), [
                'patient_name' => 'Diubah Kasir',
                'doctor_name' => 'dr. B',
                'prescription_date' => now()->toDateString(),
                'items' => [['medicine_id' => $this->medicine->id, 'quantity' => 1, 'signa' => '1x1']],
            ])
            ->assertForbidden();

        $this->assertSame('Pasien A', $prescription->fresh()->patient_name);
    }

    /** M2: Error internal/DB tidak membocorkan pesan SQL mentah ke klien. */
    public function test_m2_internal_query_exception_is_masked_from_client(): void
    {
        $mock = Mockery::mock(DocumentExtractionService::class);
        $mock->shouldReceive('extract')->once()->andThrow(
            new QueryException('pgsql', 'select * from secret_table', [], new \Exception('SQLSTATE[42P01]: relation secret_table does not exist'))
        );
        $this->app->instance(DocumentExtractionService::class, $mock);

        $response = $this->actingAs($this->apoteker)
            ->postJson(route('api.ai.extract'), [
                'mode' => 'prescription_check',
                'image_base64' => base64_encode('fake-image'),
                'mime_type' => 'image/jpeg',
            ]);

        $response->assertStatus(502);
        $this->assertStringNotContainsString('secret_table', (string) $response->json('message'));
        $this->assertStringNotContainsString('SQLSTATE', (string) $response->json('message'));
    }

    /** M3: Validasi pembelian menolak harga 0/negatif dan overflow base_quantity. */
    public function test_m3_purchase_rejects_zero_price_and_base_quantity_overflow(): void
    {
        $basePayload = [
            'internal_receipt_number' => 'BPB-SEC-1',
            'invoice_number' => 'INV-SEC-1',
            'supplier_id' => $this->supplier->id,
            'purchase_date' => now()->toDateString(),
            'items' => [[
                'medicine_id' => $this->medicine->id,
                'batch_number' => 'B-SEC-1',
                'expired_date' => now()->addYear()->toDateString(),
                'quantity' => 5,
                'uom' => 'Box',
                'conversion_factor' => 10,
                'purchase_price' => 0,
            ]],
        ];

        $this->actingAs($this->apoteker)
            ->post(route('purchases.store'), $basePayload)
            ->assertSessionHasErrors(['items.0.purchase_price']);

        $overflowPayload = $basePayload;
        $overflowPayload['internal_receipt_number'] = 'BPB-SEC-2';
        $overflowPayload['invoice_number'] = 'INV-SEC-2';
        $overflowPayload['items'][0]['purchase_price'] = 50000;
        $overflowPayload['items'][0]['quantity'] = 500;
        $overflowPayload['items'][0]['conversion_factor'] = 50000; // 25.000.000 > 10.000.000

        $this->actingAs($this->apoteker)
            ->post(route('purchases.store'), $overflowPayload)
            ->assertSessionHasErrors(['items.0.quantity']);
    }

    /** M4: Smart Search POS ber-throttle dan membatasi panjang symptoms maks 300 karakter. */
    public function test_m4_pos_smart_search_has_throttle_and_max_length(): void
    {
        $route = Route::getRoutes()->getByName('api.pos.smart-search');
        $this->assertNotNull($route);
        $this->assertContains('throttle:20,1', $route->gatherMiddleware());

        $this->actingAs($this->kasir)
            ->postJson(route('api.pos.smart-search'), [
                'symptoms' => str_repeat('a', 301),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['symptoms']);
    }

    /** M5: Relasi user pada daftar resep hanya memuat id dan name (tidak membocorkan email/phone). */
    public function test_m5_prescription_index_only_exposes_user_id_and_name(): void
    {
        Prescription::create([
            'prescription_number' => 'RSP-SEC-002',
            'patient_name' => 'Pasien B',
            'doctor_name' => 'dr. C',
            'prescription_date' => now()->toDateString(),
            'status' => 'DRAFT',
            'user_id' => $this->apoteker->id,
        ]);

        $response = $this->actingAs($this->kasir)
            ->get(route('prescriptions.index'));

        $response->assertOk();
        $this->assertStringNotContainsString('apoteker-secret@medisync.test', $response->getContent());
    }

    /** L3: Verifikasi AI menolak verifikasi ulang (409) dan membatasi items maks 100. */
    public function test_l3_ai_verify_rejects_already_verified_and_excessive_items(): void
    {
        $verified = AiDocumentExtraction::create([
            'user_id' => $this->apoteker->id,
            'mode' => 'prescription_check',
            'model_name' => 'qwen2.5vl:7b',
            'source_mime_type' => 'image/jpeg',
            'source_size_bytes' => 1024,
            'status' => AiDocumentExtraction::STATUS_VERIFIED,
            'processing_time_ms' => 500,
            'raw_ai_json' => ['items' => []],
            'final_verified_json' => ['items' => []],
            'verified_at' => now(),
        ]);

        $this->actingAs($this->apoteker)
            ->postJson(route('api.ai.verify', $verified), [
                'final_verified_json' => ['items' => []],
            ])
            ->assertStatus(409);

        $pending = AiDocumentExtraction::create([
            'user_id' => $this->apoteker->id,
            'mode' => 'prescription_check',
            'model_name' => 'qwen2.5vl:7b',
            'source_mime_type' => 'image/jpeg',
            'source_size_bytes' => 1024,
            'status' => AiDocumentExtraction::STATUS_SUCCESS,
            'processing_time_ms' => 500,
            'raw_ai_json' => ['items' => []],
        ]);

        $this->actingAs($this->apoteker)
            ->postJson(route('api.ai.verify', $pending), [
                'final_verified_json' => ['items' => array_fill(0, 101, ['medicine_name' => 'Obat'])],
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['final_verified_json.items']);
    }
}
