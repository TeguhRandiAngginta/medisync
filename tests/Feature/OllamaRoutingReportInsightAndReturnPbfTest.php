<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Medicine;
use App\Models\MedicineCategory;
use App\Models\ProductBatch;
use App\Models\Role;
use App\Models\Sale;
use App\Models\SaleDetail;
use App\Models\StockAdjustment;
use App\Models\User;
use App\Services\DocumentExtractionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class OllamaRoutingReportInsightAndReturnPbfTest extends TestCase
{
    use RefreshDatabase;

    private User $superadmin;
    private User $apoteker;
    private MedicineCategory $category;

    protected function setUp(): void
    {
        parent::setUp();

        $branch = Branch::create(['code' => 'B01', 'name' => 'Pusat', 'address' => 'Langsa', 'phone' => '0812']);
        $roleSuper = Role::create(['name' => 'Superadmin', 'slug' => 'superadmin', 'description' => 'Owner']);
        $roleApt = Role::create(['name' => 'Apoteker', 'slug' => 'apoteker', 'description' => 'Apoteker']);

        $this->superadmin = User::factory()->create(['role_id' => $roleSuper->id, 'branch_id' => $branch->id, 'is_active' => true]);
        $this->apoteker = User::factory()->create(['role_id' => $roleApt->id, 'branch_id' => $branch->id, 'is_active' => true]);
        $this->category = MedicineCategory::create(['name' => 'Obat Umum', 'is_active' => true]);

        config([
            'services.ollama.base_url'                  => 'http://127.0.0.1:11434',
            'services.ollama.vision_invoice_model'      => 'qwen2.5vl:3b',
            'services.ollama.vision_prescription_model' => 'qwen2.5vl:7b',
            'services.ollama.text_model'                => 'qwen2.5:3b',
            'services.ollama.allowed_vision_models'     => ['qwen2.5vl:3b', 'qwen2.5vl:7b'],
        ]);
    }

    public function test_smart_model_routing_allowlist_and_separate_model_cache_keys(): void
    {
        $sentModels = [];

        Http::fake(function ($request) use (&$sentModels) {
            $sentModels[] = $request['model'] ?? null;

            return Http::response([
                'message' => ['content' => json_encode([
                    'invoice_number'   => 'INV-001',
                    'supplier_name'    => 'PBF',
                    'purchase_date'    => '2026-12-07',
                    'patient_name'     => 'Pasien A',
                    'doctor_name'      => 'dr. B',
                    'prescription_date'=> '2026-12-07',
                    'notes'            => null,
                    'confidence_score' => 0.9,
                    'items'            => [],
                ])],
            ]);
        });

        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
        $upload = fn () => UploadedFile::fake()->createWithContent('doc.png', $png);

        // 1. Default routing: purchase_invoice -> qwen2.5vl:3b, prescription_check -> qwen2.5vl:7b
        $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PURCHASE_INVOICE,
            'document_image' => $upload(),
        ])->assertOk()->assertJsonPath('data.model_name', 'qwen2.5vl:3b')->assertJsonPath('data.from_cache', false);

        $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PRESCRIPTION_CHECK,
            'document_image' => $upload(),
        ])->assertOk()->assertJsonPath('data.model_name', 'qwen2.5vl:7b')->assertJsonPath('data.from_cache', false);

        // 2. Override model 3b pada prescription_check TIDAK menimpa cache 7b (harus cache miss)
        $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PRESCRIPTION_CHECK,
            'model'          => 'qwen2.5vl:3b',
            'document_image' => $upload(),
        ])->assertOk()->assertJsonPath('data.model_name', 'qwen2.5vl:3b')->assertJsonPath('data.from_cache', false);

        // Panggilan kedua dengan 3b -> hit cache 3b
        $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PRESCRIPTION_CHECK,
            'model'          => 'qwen2.5vl:3b',
            'document_image' => $upload(),
        ])->assertOk()->assertJsonPath('data.from_cache', true);

        $this->assertSame(['qwen2.5vl:3b', 'qwen2.5vl:7b', 'qwen2.5vl:3b'], $sentModels);

        // 3. Model di luar allowlist ditolak (422)
        $this->actingAs($this->apoteker)->postJson(route('api.ai.extract'), [
            'mode'           => DocumentExtractionService::MODE_PRESCRIPTION_CHECK,
            'model'          => 'llama3.2-vision:90b',
            'document_image' => $upload(),
        ])->assertStatus(422)->assertJsonValidationErrors(['model']);
    }

    public function test_report_ai_insight_endpoint_rbac_metrics_and_ollama_payload(): void
    {
        $route = Route::getRoutes()->getByName('reports.ai-insight');
        $this->assertNotNull($route);
        $this->assertContains('throttle:10,1', $route->gatherMiddleware());

        // Non-superadmin ditolak (403)
        $this->actingAs($this->apoteker)->postJson(route('reports.ai-insight'), [
            'start_date' => '2026-12-01',
            'end_date'   => '2026-12-31',
        ])->assertForbidden();

        // Siapkan data penjualan & batch kritis <= 90 hari
        $med = Medicine::create([
            'medicine_category_id' => $this->category->id,
            'sku' => 'MED-AI-1', 'name' => 'Paracetamol 500mg', 'base_unit' => 'Strip',
            'selling_price' => 10000, 'min_stock' => 20, 'stock' => 5, 'is_active' => true,
        ]);
        ProductBatch::create([
            'medicine_id' => $med->id, 'batch_number' => 'BCH-CRIT', 'stock_quantity' => 5,
            'expired_date' => Carbon::today()->addDays(40)->toDateString(), 'purchase_price' => 6000,
        ]);

        $sale = Sale::create([
            'invoice_number' => 'TRX-AI-1', 'user_id' => $this->superadmin->id,
            'total_amount' => 100000, 'subtotal_amount' => 100000, 'paid_amount' => 100000,
            'change_amount' => 0, 'payment_method' => 'Cash', 'sale_date' => '2026-12-05 10:00:00',
        ]);
        SaleDetail::create([
            'sale_id' => $sale->id, 'medicine_id' => $med->id, 'batch_number' => 'BCH-CRIT',
            'quantity' => 10, 'purchase_price' => 6000, 'selling_price' => 10000, 'subtotal' => 100000,
        ]);

        Http::fake([
            'http://127.0.0.1:11434/api/chat' => Http::response([
                'message' => ['content' => json_encode([
                    'summary'         => 'Margin laba bulan ini sehat di 40%, namun ada batch mendekati ED.',
                    'recommendations' => [
                        'Prioritaskan retur PBF untuk batch BCH-CRIT sebelum melewati batas 30 hari.',
                        'Lakukan restock Paracetamol 500mg karena stok di bawah batas minimum.',
                        'Pertahankan margin 40% dengan memantau HPP pembelian PBF.',
                    ],
                    'risk_alert' => '1 batch senilai Rp 30.000 akan kedaluwarsa dalam <= 90 hari.',
                ])],
            ]),
        ]);

        $res = $this->actingAs($this->superadmin)->postJson(route('reports.ai-insight'), [
            'start_date' => '2026-12-01',
            'end_date'   => '2026-12-31',
        ]);

        $res->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.model_name', 'qwen2.5:3b')
            ->assertJsonPath('data.metrics.omzet', 100000)
            ->assertJsonPath('data.metrics.hpp', 60000)
            ->assertJsonPath('data.metrics.laba_bersih', 40000)
            ->assertJsonPath('data.metrics.margin_pct', 40)
            ->assertJsonPath('data.metrics.critical_batches_count', 1)
            ->assertJsonPath('data.metrics.critical_batches_value', 30000)
            ->assertJsonCount(3, 'data.recommendations');

        Http::assertSent(function ($request) {
            return $request->url() === 'http://127.0.0.1:11434/api/chat'
                && ($request['model'] ?? null) === 'qwen2.5:3b'
                && ($request['keep_alive'] ?? null) === '15m'
                && ($request['options']['temperature'] ?? null) == 0.2
                && ($request['options']['num_predict'] ?? null) === 350;
        });
    }

    public function test_stock_opname_supports_return_pbf_as_outgoing_stock_reduction_only(): void
    {
        $med = Medicine::create([
            'medicine_category_id' => $this->category->id,
            'sku' => 'MED-RET-1', 'name' => 'Amoxicillin 500mg', 'base_unit' => 'Strip',
            'selling_price' => 12000, 'min_stock' => 5, 'stock' => 20, 'is_active' => true,
        ]);
        $batch = ProductBatch::create([
            'medicine_id' => $med->id, 'batch_number' => 'BCH-RET-01', 'stock_quantity' => 20,
            'expired_date' => Carbon::today()->addDays(45)->toDateString(), 'purchase_price' => 7000,
        ]);

        // Penambahan stok untuk RETURN_PBF harus ditolak
        $this->actingAs($this->apoteker)->post(route('stock-adjustments.store'), [
            'product_batch_id' => $batch->id,
            'actual_stock'     => 25,
            'type'             => 'RETURN_PBF',
            'notes'            => 'Coba tambah',
        ])->assertSessionHasErrors('message');

        // Pengurangan stok (retur 8 strip -> sisa 12) berhasil
        $this->actingAs($this->apoteker)->post(route('stock-adjustments.store'), [
            'product_batch_id' => $batch->id,
            'actual_stock'     => 12,
            'type'             => 'RETURN_PBF',
            'notes'            => 'Retur 8 strip mendekati ED ke PBF',
        ])->assertSessionHasNoErrors();

        $this->assertSame(12, (int) $batch->fresh()->stock_quantity);
        $this->assertSame(12, (int) $med->fresh()->stock);
        $this->assertDatabaseHas('stock_adjustments', [
            'product_batch_id' => $batch->id,
            'type'             => 'RETURN_PBF',
            'difference'       => -8,
        ]);
        $this->assertSame(1, StockAdjustment::where('type', 'RETURN_PBF')->count());
    }
}
