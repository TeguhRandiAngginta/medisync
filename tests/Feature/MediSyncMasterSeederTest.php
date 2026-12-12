<?php

namespace Tests\Feature;

use App\Models\LocationType;
use App\Models\Medicine;
use App\Models\MedicineCategory;
use App\Models\Prescription;
use App\Models\PrescriptionItem;
use App\Models\ProductBatch;
use App\Models\Purchase;
use App\Models\PurchaseDetail;
use App\Models\Rack;
use App\Models\StockAdjustment;
use App\Models\Supplier;
use App\Models\SupplierType;
use App\Services\InventoryService;
use Carbon\Carbon;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\MediSyncMasterSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MediSyncMasterSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_master_seeder_cleans_legacy_obt_is_idempotent_and_matches_all_specs(): void
    {
        // Simulasikan sisa data lama berkode OBT-* sebelum seeder dijalankan
        $legacyCat = MedicineCategory::create(['name' => 'Obat Bebas', 'is_active' => true]);
        Medicine::create([
            'medicine_category_id' => $legacyCat->id,
            'sku'                  => 'OBT-001',
            'name'                 => 'Legacy Paracetamol',
            'generic_name'         => 'Paracetamol',
            'base_unit'            => 'Strip',
            'selling_price'        => 5000,
            'min_stock'            => 5,
            'is_active'            => true,
        ]);

        // Jalankan dua kali untuk menguji idempotensi penuh
        $this->seed(DatabaseSeeder::class);
        $this->seed(MediSyncMasterSeeder::class);

        // 0. Pastikan obat OBT-* bersih tanpa duplikat dan tabel prescriptions kosong
        $this->assertSame(0, Medicine::withTrashed()->where('sku', 'like', 'OBT-%')->count());
        $this->assertSame(0, Prescription::withTrashed()->count());
        $this->assertSame(0, PrescriptionItem::withTrashed()->count());

        // 1. Data Referensi
        $this->assertSame(2, LocationType::count());
        $this->assertSame(2, SupplierType::count());
        $this->assertSame(4, MedicineCategory::count());

        // 2. Data Master (5 rak, 3 supplier, 15 obat MED-001 s.d. MED-015 dengan generic_name lengkap)
        $this->assertSame(5, Rack::count());
        $this->assertSame(3, Supplier::count());
        $this->assertSame(15, Medicine::count());

        $medicines = Medicine::with('batches')->orderBy('sku')->get();
        foreach ($medicines as $idx => $medicine) {
            $expectedSku = 'MED-' . str_pad((string) ($idx + 1), 3, '0', STR_PAD_LEFT);
            $this->assertSame($expectedSku, $medicine->sku);
            $this->assertNotEmpty(trim((string) $medicine->generic_name));
            $this->assertSame((int) $medicine->batches->sum('stock_quantity'), (int) $medicine->stock);
        }

        // 3. Pembelian & Monitoring Batch (3 faktur completed, 25 detail, 25 batch dengan variasi ED tepat)
        $this->assertSame(3, Purchase::where('status', 'completed')->count());
        $this->assertSame(25, PurchaseDetail::count());
        $this->assertSame(25, ProductBatch::count());

        $today = Carbon::today();
        $karantinaCount = ProductBatch::whereBetween('expired_date', [
            $today->toDateString(),
            $today->copy()->addDays(30)->toDateString(),
        ])->count();

        $warningCount = ProductBatch::whereBetween('expired_date', [
            $today->copy()->addDays(45)->toDateString(),
            $today->copy()->addDays(75)->toDateString(),
        ])->count();

        $amanCount = ProductBatch::where('expired_date', '>', $today->copy()->addYear()->toDateString())->count();

        $this->assertSame(5, $karantinaCount);
        $this->assertSame(8, $warningCount);
        $this->assertSame(12, $amanCount);

        // 4. Stock Opname (3 riwayat: DAMAGE, EXPIRED, CORRECTION)
        $this->assertSame(3, StockAdjustment::count());
        $this->assertEqualsCanonicalizing(
            ['DAMAGE', 'EXPIRED', 'CORRECTION'],
            StockAdjustment::pluck('type')->all()
        );

        // Pastikan hasil opname tersinkronisasi ke saldo batch aktual (idempoten meski di-seed 2x)
        $this->assertSame(38, (int) ProductBatch::where('batch_number', 'BCH-OBH-A01')->value('stock_quantity'));
        $this->assertSame(8, (int) ProductBatch::where('batch_number', 'BCH-AMX-K01')->value('stock_quantity'));
        $this->assertSame(63, (int) ProductBatch::where('batch_number', 'BCH-PCT-A01')->value('stock_quantity'));

        // 5. Uji alokasi FEFO MED-001: K01 (ED +7 hari, <= 30 hari) wajib diblokir, sehingga 10 unit diambil dari W01 (ED +48 hari)
        $paracetamol = Medicine::where('sku', 'MED-001')->firstOrFail();
        $fefo = InventoryService::deductStockFEFO($paracetamol->id, 10);

        $this->assertCount(1, $fefo['batches']);
        $this->assertSame('BCH-PCT-W01', $fefo['batches'][0]['batch_number']);
        $this->assertSame(10, $fefo['batches'][0]['quantity']);
        $this->assertSame(8, (int) ProductBatch::where('batch_number', 'BCH-PCT-K01')->value('stock_quantity'));
    }
}
