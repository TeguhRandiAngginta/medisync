<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\LocationType;
use App\Models\Medicine;
use App\Models\MedicineCategory;
use App\Models\ProductBatch;
use App\Models\Purchase;
use App\Models\PurchaseDetail;
use App\Models\Rack;
use App\Models\Role;
use App\Models\StockAdjustment;
use App\Models\Supplier;
use App\Models\SupplierType;
use App\Models\User;
use App\Services\InventoryService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

class MediSyncMasterSeeder extends Seeder
{
    /**
     * Seeder utama MediSync yang bersih, atomik, dan idempoten:
     * 1. Referensi: 2 location_types, 2 supplier_types, 4 medicine_categories (BPOM)
     * 2. Data Master: 5 racks, 3 suppliers, 15 medicines (MED-001 s.d. MED-015 + generic_name)
     * 3. Pembelian & Batch: 3 faktur completed + 25 product_batches
     *    (5 batch <= 30 hari, 8 batch 45-75 hari, 12 batch > 1 tahun)
     * 4. Stock Opname: 3 riwayat stock_adjustments (DAMAGE, EXPIRED, CORRECTION)
     * 5. Tanpa data prescriptions (dikosongkan untuk demo live)
     */
    public function run(): void
    {
        DB::transaction(function () {
            $today = Carbon::today();
            $hasCurrentStockCol = Schema::hasColumn('medicines', 'current_stock');
            $hasMinimumStockCol = Schema::hasColumn('medicines', 'minimum_stock');

            // 0. Bersihkan sisa data seeder lama (termasuk kode OBT-*) bila dijalankan tanpa migrate:fresh
            $this->purgeLegacySeedData();

            // 1. Organisasi, Role, & Akun Pengguna Dasar
            $branch = Branch::updateOrCreate(
                ['code' => 'APT-01'],
                [
                    'name'      => 'Apotek Pusat MediSync',
                    'address'   => 'Jl. Kesehatan No. 1, Kota Langsa',
                    'phone'     => '08123456789',
                    'is_active' => true,
                ]
            );

            $rolesData = [
                'superadmin' => ['name' => 'Pemilik (Superadmin)', 'description' => 'Akses penuh ke seluruh sistem'],
                'apoteker'   => ['name' => 'Apoteker', 'description' => 'Akses operasional kefarmasian dan inventaris'],
                'kasir'      => ['name' => 'Kasir', 'description' => 'Akses transaksi POS, resep, dan shift kasir'],
            ];

            $roles = [];
            foreach ($rolesData as $slug => $meta) {
                $roles[$slug] = Role::updateOrCreate(
                    ['slug' => $slug],
                    ['name' => $meta['name'], 'description' => $meta['description']]
                );
            }

            $superadmin = User::updateOrCreate(
                ['email' => 'admin@medisync.com'],
                [
                    'name'      => 'Randi Superadmin',
                    'password'  => Hash::make('password'),
                    'branch_id' => $branch->id,
                    'role_id'   => $roles['superadmin']->id,
                    'is_active' => true,
                ]
            );

            $apoteker = User::updateOrCreate(
                ['email' => 'apoteker@medisync.com'],
                [
                    'name'      => 'apt. Siti Rahmawati, S.Farm.',
                    'password'  => Hash::make('password'),
                    'branch_id' => $branch->id,
                    'role_id'   => $roles['apoteker']->id,
                    'is_active' => true,
                ]
            );

            User::updateOrCreate(
                ['email' => 'kasir@medisync.com'],
                [
                    'name'      => 'Nurlaila Kasir',
                    'password'  => Hash::make('password'),
                    'branch_id' => $branch->id,
                    'role_id'   => $roles['kasir']->id,
                    'is_active' => true,
                ]
            );

            // 2. DATA REFERENSI: location_types, supplier_types, medicine_categories (4 Golongan BPOM)
            $locationTypes = [
                'ET' => $this->upsertAndRestore(LocationType::class, ['prefix_code' => 'ET'], [
                    'name'         => 'Etalase Depan',
                    'intended_for' => 'Kasir / Etalase Penjualan',
                    'description'  => 'Area pajangan obat bagian depan kasir',
                ]),
                'GD' => $this->upsertAndRestore(LocationType::class, ['prefix_code' => 'GD'], [
                    'name'         => 'Gudang Utama',
                    'intended_for' => 'Penyimpanan Stok Besar',
                    'description'  => 'Area penyimpanan stok cadangan dan karantina gudang belakang',
                ]),
            ];

            $supplierTypes = [
                'PBF' => $this->upsertAndRestore(SupplierType::class, ['prefix_code' => 'PBF'], [
                    'name'        => 'PBF Utama',
                    'description' => 'Pedagang Besar Farmasi Skala Nasional Resmi',
                ]),
                'LOK' => $this->upsertAndRestore(SupplierType::class, ['prefix_code' => 'LOK'], [
                    'name'        => 'Distributor Lokal',
                    'description' => 'Distributor atau agen farmasi wilayah lokal',
                ]),
            ];

            $categories = [
                'bebas' => $this->upsertAndRestore(MedicineCategory::class, ['name' => 'Obat Bebas'], [
                    'description' => 'Dapat dibeli bebas tanpa resep dokter (Tanda Lingkaran Hijau)',
                    'is_active'   => true,
                ]),
                'bebas_terbatas' => $this->upsertAndRestore(MedicineCategory::class, ['name' => 'Obat Bebas Terbatas'], [
                    'description' => 'Obat bebas terbatas disertai tanda peringatan P1-P6 (Lingkaran Biru)',
                    'is_active'   => true,
                ]),
                'keras' => $this->upsertAndRestore(MedicineCategory::class, ['name' => 'Obat Keras'], [
                    'description' => 'Wajib menggunakan resep dokter (Lingkaran Merah dengan huruf K)',
                    'is_active'   => true,
                ]),
                'paten' => $this->upsertAndRestore(MedicineCategory::class, ['name' => 'Obat Paten / Bermerek'], [
                    'description' => 'Sediaan obat bermerek dagang dari industri farmasi',
                    'is_active'   => true,
                ]),
            ];

            // 3. DATA MASTER: 5 Racks & 3 Suppliers
            $racksInput = [
                [
                    'code'        => 'ET-01',
                    'type'        => 'ET',
                    'name'        => 'Etalase Obat Bebas & Analgesik',
                    'description' => 'Rak depan kasir untuk obat OTC, antipiretik, dan antasida',
                ],
                [
                    'code'        => 'ET-02',
                    'type'        => 'ET',
                    'name'        => 'Etalase Sirup, Flu & Multivitamin',
                    'description' => 'Rak pajangan sirup batuk, flu, suplemen, dan vitamin',
                ],
                [
                    'code'        => 'ET-03',
                    'type'        => 'ET',
                    'name'        => 'Etalase Obat Keras & Antibiotik',
                    'description' => 'Rak khusus obat keras dan antibiotik di bawah pengawasan apoteker',
                ],
                [
                    'code'        => 'GD-01',
                    'type'        => 'GD',
                    'name'        => 'Gudang Stok Utama',
                    'description' => 'Rak penyimpanan stok cadangan suhu ruang terkendali (15-25°C)',
                ],
                [
                    'code'        => 'GD-02',
                    'type'        => 'GD',
                    'name'        => 'Gudang Antiseptik & Zona Karantina FEFO',
                    'description' => 'Area penyimpanan sediaan luar dan pemisahan batch mendekati kedaluwarsa',
                ],
            ];

            $racks = [];
            foreach ($racksInput as $r) {
                $racks[$r['code']] = $this->upsertAndRestore(Rack::class, ['code' => $r['code']], [
                    'branch_id'        => $branch->id,
                    'location_type_id' => $locationTypes[$r['type']]->id,
                    'name'             => $r['name'],
                    'description'      => $r['description'],
                    'is_active'        => true,
                ]);
            }

            $suppliersInput = [
                [
                    'code'           => 'PBF-01',
                    'type'           => 'PBF',
                    'name'           => 'PT Kimia Farma Trading & Distribution',
                    'contact_person' => 'Budi Santoso',
                    'phone'          => '064121300',
                    'email'          => 'order.aceh@kftd.co.id',
                    'address'        => 'Jl. Merdeka Barat No. 12, Kota Langsa',
                ],
                [
                    'code'           => 'PBF-02',
                    'type'           => 'PBF',
                    'name'           => 'PT Enseval Putera Megatrading Tbk',
                    'contact_person' => 'Hendra Wijaya',
                    'phone'          => '064123018',
                    'email'          => 'cs.langsa@enseval.com',
                    'address'        => 'Jl. Medan - Banda Aceh Km. 5, Langsa Baro',
                ],
                [
                    'code'           => 'LOK-01',
                    'type'           => 'LOK',
                    'name'           => 'CV Parazain Mandiri Farma',
                    'contact_person' => 'Zainal Abidin',
                    'phone'          => '064128086',
                    'email'          => 'sales@parazainfarma.co.id',
                    'address'        => 'Jl. Ahmad Yani No. 28, Kota Langsa',
                ],
            ];

            $suppliers = [];
            foreach ($suppliersInput as $s) {
                $suppliers[$s['code']] = $this->upsertAndRestore(Supplier::class, ['code' => $s['code']], [
                    'supplier_type_id' => $supplierTypes[$s['type']]->id,
                    'name'             => $s['name'],
                    'contact_person'   => $s['contact_person'],
                    'phone'            => $s['phone'],
                    'email'            => $s['email'],
                    'address'          => $s['address'],
                    'is_active'        => true,
                ]);
            }

            // 4. DATA MASTER: 15 Medicines (MED-001 s.d. MED-015 lengkap dengan generic_name)
            $medicinesInput = [
                [
                    'sku' => 'MED-001', 'barcode' => '8991002000014', 'cat' => 'bebas', 'supplier' => 'PBF-01', 'rack' => 'ET-01',
                    'name' => 'Paracetamol 500 mg', 'generic' => 'Paracetamol', 'form' => 'Tablet', 'strength' => '500 mg',
                    'rx' => false, 'unit' => 'Strip', 'sell' => 5000, 'min' => 15, 'max' => 200,
                ],
                [
                    'sku' => 'MED-002', 'barcode' => '8991002000021', 'cat' => 'bebas', 'supplier' => 'PBF-02', 'rack' => 'ET-01',
                    'name' => 'Promag Double Action', 'generic' => 'Hydrotalcite, Magnesium Hydroxide, Simethicone', 'form' => 'Tablet Kunyah', 'strength' => '200 mg',
                    'rx' => false, 'unit' => 'Strip', 'sell' => 10500, 'min' => 10, 'max' => 150,
                ],
                [
                    'sku' => 'MED-003', 'barcode' => '8991002000038', 'cat' => 'bebas_terbatas', 'supplier' => 'PBF-02', 'rack' => 'ET-02',
                    'name' => 'OBH Combi Batuk Berdahak 100 ml', 'generic' => 'Succus Liquiritiae, Ammonium Chloride', 'form' => 'Sirup', 'strength' => '100 ml',
                    'rx' => false, 'unit' => 'Botol', 'sell' => 19000, 'min' => 10, 'max' => 120,
                ],
                [
                    'sku' => 'MED-004', 'barcode' => '8991002000045', 'cat' => 'bebas_terbatas', 'supplier' => 'LOK-01', 'rack' => 'ET-01',
                    'name' => 'Cetirizine HCl 10 mg', 'generic' => 'Cetirizine Hydrochloride', 'form' => 'Tablet', 'strength' => '10 mg',
                    'rx' => false, 'unit' => 'Strip', 'sell' => 7000, 'min' => 10, 'max' => 150,
                ],
                [
                    'sku' => 'MED-005', 'barcode' => '8991002000052', 'cat' => 'keras', 'supplier' => 'PBF-01', 'rack' => 'ET-03',
                    'name' => 'Amoxicillin Trihydrate 500 mg', 'generic' => 'Amoxicillin Trihydrate', 'form' => 'Kaplet', 'strength' => '500 mg',
                    'rx' => true, 'unit' => 'Strip', 'sell' => 9500, 'min' => 15, 'max' => 200,
                ],
                [
                    'sku' => 'MED-006', 'barcode' => '8991002000069', 'cat' => 'paten', 'supplier' => 'PBF-01', 'rack' => 'ET-01',
                    'name' => 'Sanmol Forte 650 mg', 'generic' => 'Paracetamol', 'form' => 'Tablet', 'strength' => '650 mg',
                    'rx' => false, 'unit' => 'Strip', 'sell' => 6500, 'min' => 10, 'max' => 120,
                ],
                [
                    'sku' => 'MED-007', 'barcode' => '8991002000076', 'cat' => 'bebas', 'supplier' => 'PBF-02', 'rack' => 'ET-02',
                    'name' => 'Enervon-C Multivitamin', 'generic' => 'Ascorbic Acid, Vitamin B Complex', 'form' => 'Tablet', 'strength' => '500 mg',
                    'rx' => false, 'unit' => 'Strip', 'sell' => 8000, 'min' => 10, 'max' => 150,
                ],
                [
                    'sku' => 'MED-008', 'barcode' => '8991002000083', 'cat' => 'paten', 'supplier' => 'PBF-02', 'rack' => 'ET-02',
                    'name' => 'Imboost Force', 'generic' => 'Echinacea Purpurea Extract, Zinc Picolinate', 'form' => 'Kaplet', 'strength' => '250 mg',
                    'rx' => false, 'unit' => 'Strip', 'sell' => 42000, 'min' => 10, 'max' => 100,
                ],
                [
                    'sku' => 'MED-009', 'barcode' => '8991002000090', 'cat' => 'bebas_terbatas', 'supplier' => 'LOK-01', 'rack' => 'ET-01',
                    'name' => 'Ibuprofen 400 mg', 'generic' => 'Ibuprofen', 'form' => 'Tablet', 'strength' => '400 mg',
                    'rx' => false, 'unit' => 'Strip', 'sell' => 6000, 'min' => 10, 'max' => 150,
                ],
                [
                    'sku' => 'MED-010', 'barcode' => '8991002000106', 'cat' => 'keras', 'supplier' => 'PBF-01', 'rack' => 'ET-03',
                    'name' => 'Amlodipine Besylate 5 mg', 'generic' => 'Amlodipine Besylate', 'form' => 'Tablet', 'strength' => '5 mg',
                    'rx' => true, 'unit' => 'Strip', 'sell' => 8500, 'min' => 10, 'max' => 150,
                ],
                [
                    'sku' => 'MED-011', 'barcode' => '8991002000113', 'cat' => 'keras', 'supplier' => 'PBF-01', 'rack' => 'ET-03',
                    'name' => 'Cefixime Trihydrate 100 mg', 'generic' => 'Cefixime Trihydrate', 'form' => 'Kapsul', 'strength' => '100 mg',
                    'rx' => true, 'unit' => 'Strip', 'sell' => 26000, 'min' => 10, 'max' => 100,
                ],
                [
                    'sku' => 'MED-012', 'barcode' => '8991002000120', 'cat' => 'keras', 'supplier' => 'LOK-01', 'rack' => 'GD-01',
                    'name' => 'Omeprazole 20 mg', 'generic' => 'Omeprazole', 'form' => 'Kapsul', 'strength' => '20 mg',
                    'rx' => true, 'unit' => 'Strip', 'sell' => 11000, 'min' => 10, 'max' => 120,
                ],
                [
                    'sku' => 'MED-013', 'barcode' => '8991002000137', 'cat' => 'keras', 'supplier' => 'PBF-01', 'rack' => 'GD-01',
                    'name' => 'Metformin HCl 500 mg', 'generic' => 'Metformin Hydrochloride', 'form' => 'Tablet', 'strength' => '500 mg',
                    'rx' => true, 'unit' => 'Strip', 'sell' => 6500, 'min' => 15, 'max' => 200,
                ],
                [
                    'sku' => 'MED-014', 'barcode' => '8991002000144', 'cat' => 'paten', 'supplier' => 'PBF-02', 'rack' => 'ET-02',
                    'name' => 'Neurobion Forte Pink', 'generic' => 'Thiamine Mononitrate, Pyridoxine HCl, Cyanocobalamin', 'form' => 'Tablet Salut', 'strength' => '5000 mcg',
                    'rx' => false, 'unit' => 'Strip', 'sell' => 45000, 'min' => 10, 'max' => 100,
                ],
                [
                    'sku' => 'MED-015', 'barcode' => '8991002000151', 'cat' => 'bebas_terbatas', 'supplier' => 'LOK-01', 'rack' => 'GD-02',
                    'name' => 'Betadine Antiseptic Solution 30 ml', 'generic' => 'Povidone-Iodine 10%', 'form' => 'Cairan Luar', 'strength' => '30 ml',
                    'rx' => false, 'unit' => 'Botol', 'sell' => 28000, 'min' => 8, 'max' => 80,
                ],
            ];

            $medicines = [];
            $medicineSupplierMap = [];
            foreach ($medicinesInput as $m) {
                $medicine = $this->upsertAndRestore(Medicine::class, ['sku' => $m['sku']], [
                    'medicine_category_id'  => $categories[$m['cat']]->id,
                    'supplier_id'           => $suppliers[$m['supplier']]->id,
                    'rack_id'               => $racks[$m['rack']]->id,
                    'barcode'               => $m['barcode'],
                    'name'                  => $m['name'],
                    'generic_name'          => $m['generic'],
                    'dosage_form'           => $m['form'],
                    'dosage_strength'       => $m['strength'],
                    'requires_prescription' => $m['rx'],
                    'base_unit'             => $m['unit'],
                    'selling_price'         => $m['sell'],
                    'min_stock'             => $m['min'],
                    'max_stock'             => $m['max'],
                    'is_active'             => true,
                ]);

                if ($hasMinimumStockCol) {
                    DB::table('medicines')
                        ->where('id', $medicine->id)
                        ->update(['minimum_stock' => $m['min']]);
                }

                $medicines[$m['sku']] = $medicine;
                $medicineSupplierMap[$m['sku']] = $m['supplier'];
            }

            // 5. PEMBELIAN & MONITORING BATCH: 3 Faktur completed + 25 Product Batches
            // Variasi ED:
            // - 5 batch <= 30 hari (zona Karantina / Critical: +7, +10, +14, +18, +24 hari)
            // - 8 batch 45-75 hari (zona Warning: +48, +50, +52, +56, +60, +62, +65, +70 hari)
            // - 12 batch > 1 tahun (zona Aman: +390 s.d. +530 hari)
            $batchesInput = [
                // --- 5 OBAT UTAMA DEMO LINTAS-BATCH FEFO (masing-masing 3 batch = 15 batch) ---
                // MED-001 Paracetamol 500 mg (PBF-01)
                ['sku' => 'MED-001', 'batch' => 'BCH-PCT-K01', 'qty' => 8,  'hpp' => 3200,  'exp' => $today->copy()->addDays(7)],
                ['sku' => 'MED-001', 'batch' => 'BCH-PCT-W01', 'qty' => 20, 'hpp' => 3400,  'exp' => $today->copy()->addDays(48)],
                ['sku' => 'MED-001', 'batch' => 'BCH-PCT-A01', 'qty' => 60, 'hpp' => 3500,  'exp' => $today->copy()->addDays(390)],

                // MED-002 Promag Double Action (PBF-02)
                ['sku' => 'MED-002', 'batch' => 'BCH-PMG-K01', 'qty' => 6,  'hpp' => 7200,  'exp' => $today->copy()->addDays(10)],
                ['sku' => 'MED-002', 'batch' => 'BCH-PMG-W01', 'qty' => 18, 'hpp' => 7500,  'exp' => $today->copy()->addDays(52)],
                ['sku' => 'MED-002', 'batch' => 'BCH-PMG-A01', 'qty' => 50, 'hpp' => 7800,  'exp' => $today->copy()->addDays(410)],

                // MED-003 OBH Combi Batuk Berdahak 100 ml (PBF-02)
                ['sku' => 'MED-003', 'batch' => 'BCH-OBH-K01', 'qty' => 5,  'hpp' => 13500, 'exp' => $today->copy()->addDays(14)],
                ['sku' => 'MED-003', 'batch' => 'BCH-OBH-W01', 'qty' => 15, 'hpp' => 14000, 'exp' => $today->copy()->addDays(56)],
                ['sku' => 'MED-003', 'batch' => 'BCH-OBH-A01', 'qty' => 40, 'hpp' => 14500, 'exp' => $today->copy()->addDays(430)],

                // MED-004 Cetirizine HCl 10 mg (LOK-01)
                ['sku' => 'MED-004', 'batch' => 'BCH-CTZ-K01', 'qty' => 7,  'hpp' => 4200,  'exp' => $today->copy()->addDays(18)],
                ['sku' => 'MED-004', 'batch' => 'BCH-CTZ-W01', 'qty' => 20, 'hpp' => 4500,  'exp' => $today->copy()->addDays(60)],
                ['sku' => 'MED-004', 'batch' => 'BCH-CTZ-A01', 'qty' => 55, 'hpp' => 4800,  'exp' => $today->copy()->addDays(450)],

                // MED-005 Amoxicillin Trihydrate 500 mg (PBF-01)
                ['sku' => 'MED-005', 'batch' => 'BCH-AMX-K01', 'qty' => 10, 'hpp' => 5800,  'exp' => $today->copy()->addDays(24)],
                ['sku' => 'MED-005', 'batch' => 'BCH-AMX-W01', 'qty' => 25, 'hpp' => 6000,  'exp' => $today->copy()->addDays(65)],
                ['sku' => 'MED-005', 'batch' => 'BCH-AMX-A01', 'qty' => 70, 'hpp' => 6200,  'exp' => $today->copy()->addDays(480)],

                // --- 3 BATCH ZONA WARNING TAMBAHAN (45-75 hari -> total Warning = 8 batch) ---
                ['sku' => 'MED-006', 'batch' => 'BCH-SNM-W01', 'qty' => 8,  'hpp' => 4500,  'exp' => $today->copy()->addDays(50)], // Low stock (8 <= 10)
                ['sku' => 'MED-008', 'batch' => 'BCH-IMB-W01', 'qty' => 18, 'hpp' => 31000, 'exp' => $today->copy()->addDays(62)],
                ['sku' => 'MED-012', 'batch' => 'BCH-OMP-W01', 'qty' => 9,  'hpp' => 7000,  'exp' => $today->copy()->addDays(70)], // Low stock (9 <= 10)

                // --- 7 BATCH ZONA AMAN TAMBAHAN (> 1 tahun -> total Aman = 12 batch) ---
                ['sku' => 'MED-007', 'batch' => 'BCH-ENV-A01', 'qty' => 45, 'hpp' => 5500,  'exp' => $today->copy()->addDays(395)],
                ['sku' => 'MED-009', 'batch' => 'BCH-IBU-A01', 'qty' => 50, 'hpp' => 3800,  'exp' => $today->copy()->addDays(420)],
                ['sku' => 'MED-010', 'batch' => 'BCH-AML-A01', 'qty' => 35, 'hpp' => 5000,  'exp' => $today->copy()->addDays(440)],
                ['sku' => 'MED-011', 'batch' => 'BCH-CFX-A01', 'qty' => 25, 'hpp' => 17500, 'exp' => $today->copy()->addDays(460)],
                ['sku' => 'MED-013', 'batch' => 'BCH-MTF-A01', 'qty' => 65, 'hpp' => 4000,  'exp' => $today->copy()->addDays(490)],
                ['sku' => 'MED-014', 'batch' => 'BCH-NRB-A01', 'qty' => 35, 'hpp' => 33000, 'exp' => $today->copy()->addDays(510)],
                ['sku' => 'MED-015', 'batch' => 'BCH-BTD-A01', 'qty' => 30, 'hpp' => 19500, 'exp' => $today->copy()->addDays(530)],
            ];

            $batchesBySupplier = [];
            foreach ($batchesInput as $b) {
                $supplierCode = $medicineSupplierMap[$b['sku']];
                $batchesBySupplier[$supplierCode][] = $b;
            }

            $invoiceMeta = [
                'PBF-01' => [
                    'invoice' => 'INV-KFTD-2026-001',
                    'receipt' => 'RCV-2026-001',
                    'date'    => $today->copy()->subDays(14)->toDateString(),
                    'notes'   => 'Faktur penerimaan resmi obat reguler & antibiotik dari PT Kimia Farma Trading & Distribution',
                ],
                'PBF-02' => [
                    'invoice' => 'INV-ENSV-2026-002',
                    'receipt' => 'RCV-2026-002',
                    'date'    => $today->copy()->subDays(10)->toDateString(),
                    'notes'   => 'Faktur penerimaan resmi obat OTC, sirup, & suplemen dari PT Enseval Putera Megatrading Tbk',
                ],
                'LOK-01' => [
                    'invoice' => 'INV-PRZN-2026-003',
                    'receipt' => 'RCV-2026-003',
                    'date'    => $today->copy()->subDays(7)->toDateString(),
                    'notes'   => 'Faktur penerimaan resmi sediaan generik & antiseptik dari CV Parazain Mandiri Farma',
                ],
            ];

            $batchesByCode = [];
            foreach ($batchesBySupplier as $supplierCode => $items) {
                $meta = $invoiceMeta[$supplierCode];
                $totalAmount = array_reduce(
                    $items,
                    fn (float $carry, array $item) => $carry + ($item['qty'] * $item['hpp']),
                    0.0
                );

                $purchase = $this->upsertAndRestore(Purchase::class, ['invoice_number' => $meta['invoice']], [
                    'internal_receipt_number' => $meta['receipt'],
                    'supplier_id'             => $suppliers[$supplierCode]->id,
                    'user_id'                 => $apoteker->id ?? $superadmin->id,
                    'purchase_date'           => $meta['date'],
                    'total_amount'            => $totalAmount,
                    'status'                  => 'completed',
                    'notes'                   => $meta['notes'],
                ]);

                foreach ($items as $item) {
                    $medicine = $medicines[$item['sku']];
                    $expDate = $item['exp']->toDateString();
                    $subtotal = $item['qty'] * $item['hpp'];

                    $detail = $this->upsertAndRestore(
                        PurchaseDetail::class,
                        [
                            'purchase_id'  => $purchase->id,
                            'medicine_id'  => $medicine->id,
                            'batch_number' => $item['batch'],
                        ],
                        [
                            'expired_date'   => $expDate,
                            'quantity'       => $item['qty'],
                            'purchase_price' => $item['hpp'],
                            'subtotal'       => $subtotal,
                        ]
                    );

                    $batchesByCode[$item['batch']] = $this->upsertAndRestore(
                        ProductBatch::class,
                        [
                            'medicine_id'  => $medicine->id,
                            'batch_number' => $item['batch'],
                        ],
                        [
                            'purchase_detail_id' => $detail->id,
                            'stock_quantity'     => $item['qty'],
                            'expired_date'       => $expDate,
                            'purchase_price'     => $item['hpp'],
                        ]
                    );
                }
            }

            // 6. STOCK OPNAME: 3 Riwayat Stock Adjustments Realistis (DAMAGE, EXPIRED, CORRECTION)
            $adjustmentsInput = [
                [
                    'batch' => 'BCH-OBH-A01',
                    'type'  => 'DAMAGE',
                    'diff'  => -2,
                    'notes' => '2 botol OBH Combi ditemukan retak segel tutup saat pemeriksaan fisik gudang',
                    'time'  => $today->copy()->subDays(3)->setTime(10, 15),
                ],
                [
                    'batch' => 'BCH-AMX-K01',
                    'type'  => 'EXPIRED',
                    'diff'  => -2,
                    'notes' => 'Pemisahan 2 strip sampel mendekati batas karantina ED ke rak GD-02',
                    'time'  => $today->copy()->subDays(2)->setTime(14, 30),
                ],
                [
                    'batch' => 'BCH-PCT-A01',
                    'type'  => 'CORRECTION',
                    'diff'  => 3,
                    'notes' => 'Koreksi tambah 3 strip Paracetamol terselip di laci etalase depan saat audit mingguan',
                    'time'  => $today->copy()->subDay()->setTime(16, 0),
                ],
            ];

            foreach ($adjustmentsInput as $adj) {
                $batch = $batchesByCode[$adj['batch']];
                $systemStock = (int) $batch->stock_quantity;
                $actualStock = $systemStock + $adj['diff'];

                $adjustment = $this->upsertAndRestore(
                    StockAdjustment::class,
                    [
                        'product_batch_id' => $batch->id,
                        'type'             => $adj['type'],
                    ],
                    [
                        'medicine_id'  => $batch->medicine_id,
                        'user_id'      => $apoteker->id ?? $superadmin->id,
                        'system_stock' => $systemStock,
                        'actual_stock' => $actualStock,
                        'difference'   => $adj['diff'],
                        'notes'        => $adj['notes'],
                    ]
                );

                DB::table('stock_adjustments')
                    ->where('id', $adjustment->id)
                    ->update([
                        'created_at' => $adj['time'],
                        'updated_at' => $adj['time'],
                    ]);

                $batch->update(['stock_quantity' => $actualStock]);
            }

            // 7. Sinkronisasi Akhir Stok Seluruh 15 Obat dari Total Aktual Product Batches
            foreach ($medicines as $medicine) {
                InventoryService::syncMedicineStock($medicine->id);

                if ($hasCurrentStockCol) {
                    $syncedStock = (int) ProductBatch::where('medicine_id', $medicine->id)->sum('stock_quantity');
                    DB::table('medicines')
                        ->where('id', $medicine->id)
                        ->update(['current_stock' => $syncedStock]);
                }
            }
        });
    }

    /**
     * Hapus tuntas artefak seeder lama (obat OBT-*, faktur/batch demo lama, serta resep dummy)
     * agar eksekusi db:seed biasa pun menghasilkan basis data bersih tanpa duplikat.
     */
    private function purgeLegacySeedData(): void
    {
        if (Schema::hasTable('prescription_items')) {
            DB::table('prescription_items')->whereIn(
                'prescription_id',
                DB::table('prescriptions')->where('prescription_number', 'like', 'RSP-20261118-%')->select('id')
            )->delete();
        }

        if (Schema::hasTable('prescriptions')) {
            DB::table('prescriptions')->where('prescription_number', 'like', 'RSP-20261118-%')->delete();
        }

        $legacyMedicineIds = DB::table('medicines')
            ->where('sku', 'like', 'OBT-%')
            ->pluck('id');

        if ($legacyMedicineIds->isNotEmpty()) {
            if (Schema::hasTable('sale_detail_batches')) {
                DB::table('sale_detail_batches')->whereIn(
                    'sale_detail_id',
                    DB::table('sale_details')->whereIn('medicine_id', $legacyMedicineIds)->select('id')
                )->delete();
            }
            DB::table('sale_details')->whereIn('medicine_id', $legacyMedicineIds)->delete();
            DB::table('stock_adjustments')->whereIn('medicine_id', $legacyMedicineIds)->delete();
            DB::table('product_batches')->whereIn('medicine_id', $legacyMedicineIds)->delete();
            DB::table('purchase_details')->whereIn('medicine_id', $legacyMedicineIds)->delete();
            DB::table('medicines')->whereIn('id', $legacyMedicineIds)->delete();
        }

        DB::table('purchases')
            ->where('invoice_number', 'like', 'INV-PBF-2026-%')
            ->orWhere('invoice_number', 'like', 'INV-%-DEMO-%')
            ->delete();

        DB::table('product_batches')
            ->where('batch_number', 'like', 'BCH-2026-%')
            ->orWhere('batch_number', 'like', 'BCH-%-W1')
            ->orWhere('batch_number', 'like', 'BCH-%-M2')
            ->orWhere('batch_number', 'like', 'BCH-%-Y1')
            ->delete();
    }

    /**
     * Upsert aman untuk model SoftDeletes agar bebas bentrok unique constraint dan otomatis ter-restore.
     *
     * @template TModel of \Illuminate\Database\Eloquent\Model
     * @param class-string<TModel> $modelClass
     * @return TModel
     */
    private function upsertAndRestore(string $modelClass, array $attributes, array $values)
    {
        $record = $modelClass::withTrashed()->updateOrCreate($attributes, $values);

        if (method_exists($record, 'trashed') && $record->trashed()) {
            $record->restore();
        }

        return $record;
    }
}
