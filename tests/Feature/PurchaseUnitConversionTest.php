<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Medicine;
use App\Models\MedicineCategory;
use App\Models\ProductBatch;
use App\Models\Purchase;
use App\Models\PurchaseDetail;
use App\Models\Role;
use App\Models\Supplier;
use App\Models\SupplierType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PurchaseUnitConversionTest extends TestCase
{
    use RefreshDatabase;

    private Medicine $medicine;
    private Supplier $supplier;

    protected function setUp(): void
    {
        parent::setUp();

        $role = Role::create(['name' => 'Apoteker', 'slug' => 'apoteker', 'description' => 'x']);
        $branch = Branch::create(['code' => 'C1', 'name' => 'Cabang', 'address' => 'x', 'phone' => '1']);
        $user = User::factory()->create(['role_id' => $role->id, 'branch_id' => $branch->id, 'is_active' => true]);
        $category = MedicineCategory::create(['name' => 'Obat', 'is_active' => true]);
        $type = SupplierType::create(['name' => 'PBF', 'prefix_code' => 'PBF']);
        $this->supplier = Supplier::create(['supplier_type_id' => $type->id, 'code' => 'S1', 'name' => 'PBF Sehat', 'is_active' => true]);
        $this->medicine = Medicine::create([
            'medicine_category_id' => $category->id, 'name' => 'Paracetamol', 'sku' => 'PCT', 'base_unit' => 'Tablet',
            'selling_price' => 10000, 'min_stock' => 1, 'is_active' => true,
        ]);
        $this->actingAs($user);
    }

    private function buy(array $itemOverrides): \Illuminate\Testing\TestResponse
    {
        return $this->post(route('purchases.store'), [
            'internal_receipt_number' => 'BPB-' . uniqid(),
            'invoice_number' => 'INV-' . uniqid(),
            'supplier_id' => $this->supplier->id,
            'purchase_date' => now()->toDateString(),
            'items' => [array_merge([
                'medicine_id' => $this->medicine->id, 'batch_number' => 'B1',
                'expired_date' => now()->addYear()->toDateString(),
                'quantity' => 5, 'uom' => 'Box', 'purchase_price' => 25000,
            ], $itemOverrides)],
        ]);
    }

    public function test_box_purchase_is_converted_to_base_unit_stock_and_hpp(): void
    {
        $this->buy(['conversion_factor' => 10])->assertSessionHasNoErrors();

        $batch = ProductBatch::firstOrFail();
        $detail = PurchaseDetail::firstOrFail();

        $this->assertSame(50, (int) $batch->stock_quantity);          // 5 Box x 10
        $this->assertEquals(2500.00, (float) $batch->purchase_price); // 25.000 / 10 per Tablet
        $this->assertSame(50, (int) $detail->quantity);
        $this->assertEquals(2500.00, (float) $detail->purchase_price);
        $this->assertSame('Box', $detail->uom);
        $this->assertSame(10, (int) $detail->conversion_factor);
        $this->assertSame(5, (int) $detail->purchase_qty);
        $this->assertEquals(25000.00, (float) $detail->purchase_unit_price);
        $this->assertEquals(125000.00, (float) $detail->subtotal);
        $this->assertEquals(125000.00, (float) Purchase::firstOrFail()->total_amount);
        $this->assertSame(50, (int) $this->medicine->fresh()->stock);
    }

    public function test_non_base_unit_without_conversion_factor_is_rejected(): void
    {
        $this->buy([])->assertSessionHasErrors('items.0.conversion_factor');

        $this->assertSame(0, Purchase::count());
        $this->assertSame(0, ProductBatch::count());
    }

    public function test_base_unit_purchase_ignores_client_factor(): void
    {
        $this->buy(['uom' => 'tablet', 'conversion_factor' => 999, 'quantity' => 20, 'purchase_price' => 1500])
            ->assertSessionHasNoErrors();

        $batch = ProductBatch::firstOrFail();
        $this->assertSame(20, (int) $batch->stock_quantity);
        $this->assertEquals(1500.00, (float) $batch->purchase_price);
        $this->assertSame(1, (int) PurchaseDetail::firstOrFail()->conversion_factor);
    }
}
