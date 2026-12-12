# RANCANGAN BASIS DATA (ERD 9 TAHAP) DAN USE CASE DIAGRAM SISTEM MEDISYNC

## 4.1 Perancangan Sistem dan Basis Data

Sub-bab ini menguraikan rancangan arsitektur fungsional dan pemodelan basis data relasional PostgreSQL pada aplikasi MediSync sebelum tahap implementasi antarmuka. Pemodelan fungsional disusun menggunakan *Use Case Diagram* berdasarkan spesifikasi otorisasi tiga peran pengguna, sedangkan pemodelan struktural basis data disusun secara sistematis melalui sembilan tahapan perancangan *Entity Relationship Diagram* (ERD) pada dua puluh tabel operasional aktif yang disinkronkan sepenuhnya terhadap skema migrasi aplikasi.

---

### 4.1.1 Perancangan *Use Case Diagram*

Pemodelan interaksi fungsional antara pengguna dengan sistem MediSync dirancang menggunakan *Use Case Diagram* untuk memetakan batas sistem (*system boundary*) serta pembagian hak akses berbasis peran atau *Role-Based Access Control* (RBAC). Berdasarkan konfigurasi *middleware* otorisasi pada rute aplikasi dan pengendali akses di tingkat *controller*, sistem MediSync melibatkan tiga aktor utama yang tersusun dalam hierarki pewarisan wewenang (*generalization*), yaitu Kasir pada tingkat operasional transaksi, Apoteker pada tingkat pengelolaan kefarmasian dan inventaris, serta Pemilik (*Superadmin*) pada tingkat eksekutif yang mewarisi seluruh kemampuan Apoteker maupun Kasir.

Aktor Kasir memiliki akses terhadap enam aktivitas operasional harian yang mencakup autentikasi serta pengelolaan profil akun, pemantauan ringkasan *dashboard* beserta peringatan kedaluwarsa obat, pembukaan dan penutupan *shift* kasir untuk rekonsiliasi uang fisik di laci kas, pencatatan transaksi penjualan pada modul *Point of Sale* (POS) beserta pencetakan struk, penginputan data resep dokter yang masuk, serta peninjauan riwayat penjualan pribadi. Pada saat Kasir mengeksekusi transaksi penjualan POS, sistem secara mutlak menjalankan relasi *include* ke proses alokasi dan pemotongan stok *batch* otomatis menggunakan metode *First Expired First Out* (FEFO), serta menyediakan kapabilitas opsional melalui relasi *extend* berupa pencarian obat berbasis keluhan gejala berbantuan kecerdasan buatan (*Smart Search*) dan penebusan resep dokter yang berstatus *draft*. Penginputan resep dokter juga dilengkapi relasi *extend* menuju fitur ekstraksi foto resep otomatis berbasis kecerdasan buatan untuk mempercepat pembacaan nama obat dan aturan pakai (*signa*).

Aktor Apoteker mewarisi seluruh hak akses operasional Kasir dan memperoleh wewenang tambahan pada modul inventaris serta kefarmasian, yang meliputi pengelolaan katalog *master* obat beserta keranjang sampah (*trash*) obat, pengelolaan data pemasok, penataan lokasi rak penyimpanan, pencatatan faktur pembelian dari Pedagang Besar Farmasi (PBF) beserta pencetakan bukti dalam format dokumen portabel, pemantauan daftar *batch* persediaan menurut status tanggal kedaluwarsa, pelaksanaan *stock opname* untuk penyesuaian selisih stok fisik, serta penyuntingan, penghapusan, dan pemulihan dokumen resep. Proses pencatatan faktur pembelian PBF memiliki relasi *include* wajib terhadap registrasi *product batch* baru beserta tanggal kedaluwarsanya, serta memiliki relasi *extend* opsional berupa pemindaian foto nota faktur PBF berbasis kecerdasan buatan. Selanjutnya, aktor Pemilik (*Superadmin*) mewarisi seluruh kapabilitas Apoteker dan memegang hak eksklusif atas lima fungsi eksekutif, yaitu pengelolaan *master* referensi sistem (tipe lokasi, tipe pemasok, dan golongan obat standar BPOM), manajemen akun pengguna beserta penetapan peran, peninjauan laporan keuangan komprehensif yang mencakup Harga Pokok Penjualan (HPP) dan buku besar mutasi stok (*stock ledger*) beserta ekspor ke Microsoft Excel, pemeriksaan rekam jejak aktivitas pada *audit trail*, serta pemulihan maupun penghapusan permanen atas rekaman transaksi yang berada di dalam *trash*. Gambar 4.1 menampilkan rancangan *Use Case Diagram* sistem MediSync yang memvisualisasikan interaksi ketiga aktor tersebut.

```mermaid
flowchart LR
    %% Definisi Aktor
    Kasir["Aktor: Kasir"]
    Apoteker["Aktor: Apoteker"]
    Pemilik["Aktor: Pemilik (Superadmin)"]

    %% Generalisasi Hak Akses Aktor (Inheritance RBAC)
    Pemilik -->|Generalisasi Peran| Apoteker
    Apoteker -->|Generalisasi Peran| Kasir

    subgraph MediSync["Sistem Informasi Manajemen Apotek MediSync"]
        direction LR

        subgraph GrupUmum["Modul Operasional Kasir & Layanan Resep"]
            UC_Auth(["Autentikasi & Kelola Profil"])
            UC_Dash(["Lihat Dashboard & Peringatan FEFO"])
            UC_Shift(["Buka & Tutup Shift Kasir (Rekonsiliasi Kas)"])
            UC_POS(["Transaksi Penjualan POS & Cetak Struk"])
            UC_FEFO(["Alokasi & Potong Stok Batch FEFO"])
            UC_SmartSearch(["Pencarian Obat Berbasis Gejala AI"])
            UC_RedeemRx(["Penebusan Resep Dokter di POS"])
            UC_InputRx(["Input & Lihat Resep Masuk"])
            UC_ScanRx(["Ekstraksi Foto Resep via AI"])
            UC_SalesHist(["Lihat Riwayat Penjualan"])
        end

        subgraph GrupFarmasi["Modul Inventaris & Kefarmasian"]
            UC_Med(["Kelola Master Obat & Trash Obat"])
            UC_Sup(["Kelola Data Supplier"])
            UC_Rack(["Kelola Lokasi Rak Penyimpanan"])
            UC_PO(["Kelola Faktur Pembelian PBF & Cetak PDF"])
            UC_RegBatch(["Registrasi Product Batch & Tanggal ED"])
            UC_ScanInv(["Ekstraksi Foto Faktur PBF via AI"])
            UC_BatchMon(["Pantau Daftar Batch & Status Kedaluwarsa"])
            UC_Opname(["Kelola Stock Opname & Penyesuaian Stok"])
            UC_ManageRx(["Edit, Hapus & Pulihkan Resep"])
        end

        subgraph GrupEksekutif["Modul Eksekutif, Referensi & Audit"]
            UC_Ref(["Kelola Master Referensi (Tipe Lokasi, Supplier, Kategori BPOM)"])
            UC_User(["Kelola Akun Pengguna & Role"])
            UC_Report(["Lihat Laporan Keuangan, HPP, Buku Besar Stok & Ekspor Excel"])
            UC_Audit(["Lihat Audit Trail Aktivitas Sistem"])
            UC_TrashTx(["Pulihkan & Hapus Permanen Trash Transaksi"])
        end

        %% Relasi Include & Extend
        UC_POS -. "«include»" .-> UC_FEFO
        UC_POS -. "«extend»" .-> UC_SmartSearch
        UC_POS -. "«extend»" .-> UC_RedeemRx
        UC_InputRx -. "«extend»" .-> UC_ScanRx

        UC_PO -. "«include»" .-> UC_RegBatch
        UC_PO -. "«extend»" .-> UC_ScanInv
    end

    %% Asosiasi Aktor Kasir (otomatis diwarisi Apoteker & Pemilik)
    Kasir --> UC_Auth
    Kasir --> UC_Dash
    Kasir --> UC_Shift
    Kasir --> UC_POS
    Kasir --> UC_InputRx
    Kasir --> UC_SalesHist

    %% Asosiasi Aktor Apoteker (otomatis diwarisi Pemilik)
    Apoteker --> UC_Med
    Apoteker --> UC_Sup
    Apoteker --> UC_Rack
    Apoteker --> UC_PO
    Apoteker --> UC_BatchMon
    Apoteker --> UC_Opname
    Apoteker --> UC_ManageRx

    %% Asosiasi Eksklusif Aktor Pemilik (Superadmin)
    Pemilik --> UC_Ref
    Pemilik --> UC_User
    Pemilik --> UC_Report
    Pemilik --> UC_Audit
    Pemilik --> UC_TrashTx
```

*Gambar 4.1 Use Case Diagram Sistem Informasi Manajemen Apotek MediSync*

---

### 4.1.2 Perancangan *Entity Relationship Diagram* (ERD) Sembilan Tahap

Perancangan struktur basis data relasional pada MediSync dilaksanakan secara bertahap melalui sembilan langkah rekayasa basis data guna menjamin integritas referensial, ketertelusuran pergerakan stok per *batch*, akurasi perhitungan HPP, serta pencegahan anomali transaksi konkuren pada mesin basis data PostgreSQL.

#### 1. Tahap 1: Identifikasi Entitas

Tahap pertama dalam perancangan basis data MediSync adalah mengidentifikasi seluruh objek data riil maupun konseptual yang diperlukan untuk menopang proses bisnis operasional apotek secara menyeluruh. Berdasarkan hasil analisis kebutuhan sistem dan pemeriksaan skema migrasi aktif, diidentifikasi sebanyak dua puluh entitas operasional yang dikelompokkan ke dalam empat domain fungsional. Kelompok pertama adalah domain organisasi, otorisasi, dan keamanan yang mencakup entitas `branches` untuk menyimpan identitas cabang apotek, `roles` untuk mendefinisikan tingkat wewenang akses, `users` untuk merekam akun pegawai apotek, serta `audit_logs` untuk mencatat jejak aktivitas perubahan data penting. Kelompok kedua adalah domain referensi dan katalog *master* farmasi yang terdiri atas entitas `location_types` sebagai pengklasifikasi zona penyimpanan, `racks` sebagai representasi fisik rak atau etalase obat, `supplier_types` sebagai pengklasifikasi jenis mitra pemasok, `suppliers` sebagai data perusahaan pemasok farmasi, `medicine_categories` sebagai penggolongan regulasi obat standar BPOM, serta `medicines` sebagai katalog induk sediaan obat. Kelompok ketiga adalah domain pengadaan dan pengendalian persediaan berbasis *batch* yang mencakup entitas `purchases` sebagai dokumen induk faktur pembelian PBF, `purchase_details` sebagai rincian baris barang yang dibeli, `product_batches` sebagai penyimpan saldo stok per nomor *batch* dan tanggal kedaluwarsa untuk eksekusi metode FEFO, serta `stock_adjustments` sebagai pencatat berita acara penyesuaian fisik *stock opname*. Kelompok keempat adalah domain pelayanan resep, manajemen kasir, dan transaksi penjualan yang meliputi entitas `prescriptions` sebagai dokumen induk resep dokter, `prescription_items` sebagai rincian obat dan aturan pakai resep, `cash_registers` sebagai pencatat sesi *shift* dan rekonsiliasi laci kasir, `sales` sebagai dokumen induk struk penjualan POS, `sale_details` sebagai rincian baris item obat yang terjual, serta `sale_detail_batches` sebagai entitas jembatan pencatat alokasi pemotongan stok spesifik lintas-*batch* pada setiap transaksi penjualan.

#### 2. Tahap 2: Penentuan Atribut

Setelah kedua puluh entitas operasional teridentifikasi, tahap kedua dilakukan dengan menetapkan atribut-atribut yang relevan beserta tipe data yang presisi pada setiap entitas. Entitas organisasi dan pengguna dilengkapi atribut identitas serta kendali akses seperti `code`, `name`, `address`, `phone`, dan `is_active` pada `branches`, atribut `slug` pada `roles`, atribut kredensial `email`, `password`, `remember_token`, dan `email_verified_at` pada `users`, serta atribut pelacakan `module`, `action`, `description`, dan `ip_address` pada `audit_logs`. Pada kelompok katalog *master*, entitas `location_types` dan `supplier_types` memiliki atribut `prefix_code` untuk pembakuan kode otomatis pada `racks` dan `suppliers`, sementara entitas `medicines` dirancang memuat spesifikasi farmasetis lengkap yang meliputi `sku`, `barcode`, `name`, `generic_name`, `dosage_form`, `dosage_strength`, `requires_prescription`, `base_unit`, `selling_price` bertipe `decimal(15,2)`, parameter pengendali persediaan `min_stock`, `max_stock`, dan `stock`, beserta kolom kompatibilitas `current_stock` dan `minimum_stock`. Pada kelompok transaksi inventaris dan penjualan, seluruh atribut moneter seperti `total_amount`, `purchase_price`, `selling_price`, `subtotal_amount`, `discount_amount`, `paid_amount`, `change_amount`, `cash_amount`, `qris_amount`, `transfer_amount`, `opening_amount`, `closing_amount`, `expected_cash_amount`, hingga `cash_difference` ditetapkan menggunakan tipe numerik presisi pasti `decimal(15,2)` guna menghindari galat pembulatan titik mengambang (*floating-point error*). Selain itu, setiap entitas dilengkapi atribut waktu pencatatan `created_at` dan `updated_at`, serta mayoritas tabel *master* dan transaksi dibekali atribut `deleted_at` bertipe `timestamp` untuk mendukung mekanisme penghapusan semu (*soft deletes*) sehingga riwayat transaksi historis tetap terlindungi dari kerusakan referensial.

#### 3. Tahap 3: Penentuan Kardinalitas Relasi

Tahap ketiga menetapkan derajat kardinalitas hubungan antar-entitas berdasarkan aturan bisnis operasional apotek serta sifat wajib atau opsional (*nullable*) pada skema basis data. Satu cabang pada `branches` wajib menaungi nol atau banyak rak pada `racks` (`1:N`) dan dapat memiliki nol atau banyak akun pegawai pada `users` (`0..1:N`), sedangkan satu peran pada `roles` dapat dimiliki oleh banyak pengguna pada `users` (`0..1:N`). Satu pengguna pada `users` memiliki relasi *one-to-many* wajib (`1:N`) sebagai pencatat atas banyak faktur `purchases`, penyesuaian `stock_adjustments`, dokumen `prescriptions`, sesi `cash_registers`, serta transaksi `sales`, dan memiliki relasi opsional (`0..1:N`) terhadap `audit_logs` agar jejak audit tetap tersimpan meskipun akun pengguna dihapus. Pada domain referensi, satu `location_types` mengelompokkan banyak `racks` (`0..1:N`), satu `supplier_types` mengelompokkan banyak `suppliers` (`0..1:N`), dan satu `medicine_categories` wajib mengklasifikasikan banyak `medicines` (`1:N`), di mana setiap obat pada `medicines` juga dapat dikaitkan ke satu pemasok utama pada `suppliers` (`0..1:N`) dan satu lokasi rak pada `racks` (`0..1:N`). Hubungan *many-to-many* antara faktur pembelian dan obat diuraikan melalui entitas asosiatif `purchase_details` sehingga satu `purchases` memuat satu atau banyak `purchase_details` (`1:1..N`) dan satu `medicines` dirujuk oleh banyak `purchase_details` (`1:N`). Setiap baris `purchase_details` selanjutnya menghasilkan pencatatan stok pada `product_batches` (`0..1:N`), sementara satu `medicines` membawahi banyak `product_batches` (`1:N`) dan banyak `stock_adjustments` (`1:N`). Demikian pula, satu `prescriptions` memuat satu atau banyak `prescription_items` (`1:1..N`), satu sesi `cash_registers` menaungi banyak transaksi `sales` (`0..1:N`), dan satu `sales` merinci satu atau banyak `sale_details` (`1:1..N`). Mengingat satu baris penjualan obat berkuantitas besar dalam metode FEFO dapat memotong stok dari dua atau lebih *batch* berbeda sekaligus, hubungan *many-to-many* antara `sale_details` dan `product_batches` dipecah melalui tabel asosiatif `sale_detail_batches` dengan kardinalitas `1:N` dari kedua sisi induknya.

#### 4. Tahap 4: Pembuatan Diagram ERD

Berdasarkan identifikasi entitas, penetapan tipe atribut, dan pemetaan kardinalitas relasi yang telah dirumuskan pada tahap sebelumnya, disusunlah model visual struktur basis data menggunakan notasi *crow's foot*. Gambar 4.2 menyajikan rancangan *Entity Relationship Diagram* (ERD) untuk dua puluh tabel operasional aktif pada sistem MediSync yang selaras seratus persen dengan struktur kolom migrasi PostgreSQL.

```mermaid
erDiagram
    branches |o--o{ users : "branch_id"
    branches ||--o{ racks : "branch_id"
    roles |o--o{ users : "role_id"
    users |o--o{ audit_logs : "user_id"
    users ||--o{ purchases : "user_id"
    users ||--o{ stock_adjustments : "user_id"
    users ||--o{ prescriptions : "user_id"
    users ||--o{ cash_registers : "user_id"
    users ||--o{ sales : "user_id"

    location_types |o--o{ racks : "location_type_id"
    supplier_types |o--o{ suppliers : "supplier_type_id"
    medicine_categories ||--o{ medicines : "medicine_category_id"
    suppliers |o--o{ medicines : "supplier_id"
    racks |o--o{ medicines : "rack_id"

    suppliers ||--o{ purchases : "supplier_id"
    purchases ||--|{ purchase_details : "purchase_id"
    medicines ||--o{ purchase_details : "medicine_id"

    medicines ||--o{ product_batches : "medicine_id"
    purchase_details |o--o{ product_batches : "purchase_detail_id"

    medicines ||--o{ stock_adjustments : "medicine_id"
    product_batches |o--o{ stock_adjustments : "product_batch_id"

    prescriptions ||--|{ prescription_items : "prescription_id"
    medicines ||--o{ prescription_items : "medicine_id"

    cash_registers |o--o{ sales : "cash_register_id"
    sales ||--|{ sale_details : "sale_id"
    medicines ||--o{ sale_details : "medicine_id"
    sale_details ||--o{ sale_detail_batches : "sale_detail_id"
    product_batches ||--o{ sale_detail_batches : "product_batch_id"

    branches {
        bigint id PK
        varchar name
        varchar code UK
        text address
        varchar phone
        boolean is_active
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    roles {
        bigint id PK
        varchar name
        varchar slug UK
        varchar description
        timestamp created_at
        timestamp updated_at
    }

    users {
        bigint id PK
        bigint branch_id FK
        bigint role_id FK
        varchar name
        varchar email UK
        timestamp email_verified_at
        varchar password
        varchar phone
        boolean is_active
        varchar remember_token
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    audit_logs {
        bigint id PK
        bigint user_id FK
        varchar module
        varchar action
        text description
        varchar ip_address
        timestamp created_at
        timestamp updated_at
    }

    location_types {
        bigint id PK
        varchar name
        varchar prefix_code
        varchar intended_for
        text description
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    racks {
        bigint id PK
        bigint location_type_id FK
        bigint branch_id FK
        varchar code UK
        varchar name
        varchar description
        boolean is_active
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    supplier_types {
        bigint id PK
        varchar name
        varchar prefix_code
        text description
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    suppliers {
        bigint id PK
        bigint supplier_type_id FK
        varchar code UK
        varchar name
        varchar contact_person
        varchar phone
        varchar email
        text address
        boolean is_active
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    medicine_categories {
        bigint id PK
        varchar name UK
        text description
        boolean is_active
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
    }

    medicines {
        bigint id PK
        bigint medicine_category_id FK
        bigint supplier_id FK
        bigint rack_id FK
        varchar sku UK
        varchar barcode UK
        varchar name
        int stock
        int current_stock
        int minimum_stock
        varchar generic_name
        varchar dosage_form
        varchar dosage_strength
        boolean requires_prescription
        varchar base_unit
        decimal selling_price
        int min_stock
        int max_stock
        boolean is_active
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    purchases {
        bigint id PK
        varchar internal_receipt_number UK
        varchar invoice_number UK
        bigint supplier_id FK
        bigint user_id FK
        date purchase_date
        decimal total_amount
        enum status
        text notes
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    purchase_details {
        bigint id PK
        bigint purchase_id FK
        bigint medicine_id FK
        varchar batch_number
        date expired_date
        int quantity
        decimal purchase_price
        decimal subtotal
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    product_batches {
        bigint id PK
        bigint medicine_id FK
        bigint purchase_detail_id FK
        varchar batch_number
        int stock_quantity
        date expired_date
        decimal purchase_price
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    stock_adjustments {
        bigint id PK
        bigint medicine_id FK
        bigint product_batch_id FK
        bigint user_id FK
        int system_stock
        int actual_stock
        int difference
        enum type
        text notes
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    prescriptions {
        bigint id PK
        varchar prescription_number UK
        varchar patient_name
        varchar doctor_name
        date prescription_date
        enum status
        text notes
        varchar attachment
        bigint user_id FK
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    prescription_items {
        bigint id PK
        bigint prescription_id FK
        bigint medicine_id FK
        int quantity
        varchar signa
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    cash_registers {
        bigint id PK
        bigint user_id FK
        datetime opened_at
        datetime closed_at
        decimal opening_amount
        decimal closing_amount
        decimal system_cash_amount
        decimal system_qris_amount
        decimal system_transfer_amount
        decimal expected_cash_amount
        decimal cash_difference
        text notes
        enum status
        timestamp created_at
        timestamp updated_at
    }

    sales {
        bigint id PK
        varchar invoice_number UK
        bigint user_id FK
        bigint cash_register_id FK
        datetime sale_date
        decimal subtotal_amount
        decimal discount_amount
        decimal total_amount
        varchar status
        decimal paid_amount
        decimal change_amount
        varchar payment_method
        decimal cash_amount
        decimal qris_amount
        decimal transfer_amount
        varchar customer_name
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    sale_details {
        bigint id PK
        bigint sale_id FK
        bigint medicine_id FK
        varchar batch_number
        int quantity
        decimal selling_price
        decimal purchase_price
        decimal subtotal
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    sale_detail_batches {
        bigint id PK
        bigint sale_detail_id FK
        bigint product_batch_id FK
        int quantity
        decimal purchase_price
        timestamp created_at
        timestamp updated_at
    }
```

*Gambar 4.2 Entity Relationship Diagram (ERD) Dua Puluh Tabel Operasional Aktif MediSync*

#### 5. Tahap 5: Penetapan Kunci Utama (*Primary Key*)

Tahap kelima menetapkan pengenal unik baris atau *Primary Key* (PK) pada masing-masing tabel agar setiap rekaman memiliki identitas tunggal yang tidak berubah sepanjang siklus hidup data. Seluruh dua puluh tabel operasional pada MediSync mengadopsi pendekatan *surrogate key* berupa kolom `id` bertipe `bigint unsigned` dengan mekanisme penambahan otomatis (*auto increment* / `bigserial` pada PostgreSQL) guna mengoptimalkan kecepatan operasi penggabungan tabel (*join*) serta efisiensi indeks pohon biner (*B-Tree index*). Di samping kunci utama buatan tersebut, sistem tetap menegakkan keunikan atribut bisnis alami melalui kendala *Unique Key* (UK) pada kolom `code` di tabel `branches`, `racks`, dan `suppliers`, kolom `slug` di tabel `roles`, kolom `email` di tabel `users`, kolom `name` di tabel `medicine_categories`, kolom `sku` dan `barcode` di tabel `medicines`, kolom `internal_receipt_number` dan `invoice_number` di tabel `purchases`, kolom `prescription_number` di tabel `prescriptions`, serta kolom `invoice_number` di tabel `sales`. Khusus pada tabel `cash_registers`, diterapkan pula indeks unik parsial PostgreSQL (`CREATE UNIQUE INDEX cash_registers_one_open_shift_per_user ON cash_registers (user_id) WHERE status = 'open'`) untuk menjamin secara struktural bahwa seorang kasir tidak mungkin membuka lebih dari satu sesi *shift* aktif secara bersamaan akibat pengiriman permintaan ganda.

#### 6. Tahap 6: Penetapan Kunci Tamu (*Foreign Key*)

Tahap keenam menetapkan kunci tamu atau *Foreign Key* (FK) beserta aturan tindakan referensial (*on delete action*) untuk menjaga keutuhan relasi antar-tabel di tingkat mesin basis data. Kebijakan pembatasan penghapusan atau *restrict on delete* diterapkan pada relasi kritikal yang memiliki nilai historis keuangan dan kepatuhan farmasi, meliputi `users.branch_id` dan `racks.branch_id` yang merujuk `branches.id`, `users.role_id` yang merujuk `roles.id`, `suppliers.supplier_type_id` yang merujuk `supplier_types.id`, `medicines.medicine_category_id` yang merujuk `medicine_categories.id`, `purchases.supplier_id` yang merujuk `suppliers.id`, `purchase_details.medicine_id` dan `sale_details.medicine_id` yang merujuk `medicines.id`, serta `sales.user_id`, `purchases.user_id`, dan `prescriptions.user_id` yang merujuk `users.id`. Kebijakan pengosongan referensi atau *set null on delete* diterapkan pada relasi atribut pelengkap yang bersifat fleksibel, yakni `audit_logs.user_id` terhadap `users.id`, `racks.location_type_id` terhadap `location_types.id`, `medicines.supplier_id` terhadap `suppliers.id`, `medicines.rack_id` terhadap `racks.id`, `product_batches.purchase_detail_id` terhadap `purchase_details.id`, serta `sales.cash_register_id` terhadap `cash_registers.id`. Sementara itu, kebijakan penghapusan berantai atau *cascade on delete* diterapkan secara ketat pada entitas anak yang keberadaannya bergantung mutlak pada entitas induk, yaitu `purchase_details.purchase_id` terhadap `purchases.id`, `prescription_items.prescription_id` terhadap `prescriptions.id`, `sale_details.sale_id` terhadap `sales.id`, `sale_detail_batches.sale_detail_id` terhadap `sale_details.id`, `sale_detail_batches.product_batch_id` terhadap `product_batches.id`, serta relasi pada `product_batches` dan `stock_adjustments` terhadap `medicines.id`.

#### 7. Tahap 7: Normalisasi Data (1NF hingga 3NF)

Tahap ketujuh mengevaluasi rancangan skema menggunakan kaidah normalisasi basis data dari *First Normal Form* (1NF) hingga *Third Normal Form* (3NF) untuk mengeliminasi redundansi dan mencegah anomali penyisipan, pembaruan, maupun penghapusan. Seluruh tabel pada MediSync telah memenuhi bentuk normal pertama (1NF) karena setiap perpotongan baris dan kolom hanya menyimpan satu nilai atomik tunggal tanpa adanya atribut bernilai jamak (*multivalued attribute*) ataupun kelompok berulang; sebagai contoh, daftar banyak obat dalam satu struk kasir atau satu lembar resep tidak disimpan sebagai deretan teks yang dipisahkan koma di tabel induk, melainkan dipecah ke dalam baris-baris atomik pada `sale_details` dan `prescription_items`. Selanjutnya, skema telah memenuhi bentuk normal kedua (2NF) karena seluruh atribut non-kunci bergantung fungsional penuh terhadap kunci utama tabelnya masing-masing tanpa menyisakan ketergantungan parsial (*partial dependency*); informasi spesifikasi obat seperti `generic_name`, `dosage_form`, dan `base_unit` hanya disimpan satu kali pada tabel `medicines`, sedangkan tabel rincian transaksi seperti `purchase_details` dan `sale_details` hanya menyimpan kuantitas serta tangkapan harga historis (`purchase_price` dan `selling_price`) yang memang merupakan fakta spesifik pada saat transaksi terjadi. Skema ini juga telah memenuhi bentuk normal ketiga (3NF) dengan menghilangkan ketergantungan transitif (*transitive dependency*), di mana atribut deskripsi golongan obat dipisahkan ke `medicine_categories`, atribut awalan kode lokasi dipisahkan ke `location_types`, atribut klasifikasi pemasok dipisahkan ke `supplier_types`, atribut hak akses peran dipisahkan ke `roles`, serta rincian pemotongan banyak *batch* pada satu item penjualan dipisahkan secara presisi ke `sale_detail_batches`. Keberadaan kolom agregat `stock` pada tabel `medicines` dan kolom akumulasi pembayaran sistem pada `cash_registers` merupakan denormalisasi terkendali (*controlled denormalization*) yang disinkronkan secara deterministik di dalam blok transaksi basis data (`InventoryService::syncMedicineStock()`) demi menjaga kecepatan pembacaan katalog POS dan peringatan stok menipis tanpa mengorbankan konsistensi sumber kebenaran tunggal (*single source of truth*) pada tabel `product_batches`.

#### 8. Tahap 8: Tinjauan dan Validasi Skenario (*FEFO & Transaksi*)

Tahap kedelapan menguji ketangguhan rancangan skema terhadap skenario operasional nyata di apotek, khususnya siklus alokasi *First Expired First Out* (FEFO) dan transaksi penjualan POS secara simultan. Ketika Apoteker menyimpan faktur pembelian baru dari pemasok pada tabel `purchases` dengan status `completed`, sistem dalam satu kesatuan transaksi atomik menyisipkan rincian barang ke `purchase_details`, menerbitkan rekaman persediaan fisik baru pada `product_batches` lengkap dengan `batch_number`, `expired_date`, `stock_quantity`, dan `purchase_price`, lalu menyinkronkan total stok aktif ke kolom `medicines.stock`. Sebelum melayani pembeli di kasir, petugas wajib membuka sesi *shift* pada `cash_registers` dengan menginput `opening_amount`; setiap pembayaran tunai bersih (`cash_amount`), QRIS (`qris_amount`), dan *transfer* (`transfer_amount`) pada tabel `sales` akan terhubung melalui `cash_register_id` sehingga saat penutupan *shift*, selisih kas (`cash_difference`) antara perhitungan fisik `closing_amount` terhadap `expected_cash_amount` dapat diaudit secara transparan. Pada saat pelanggan membeli obat di POS—misalnya membeli sepuluh strip Paracetamol ketika *batch* pertama yang kedaluwarsa minggu depan hanya menyisakan delapan strip dan *batch* kedua yang kedaluwarsa dua bulan lagi memiliki dua puluh strip—layanan inventaris mengeksekusi kueri penguncian baris pesimistis (`lockForUpdate()`) pada `medicines` dan `product_batches` yang belum melewati tanggal kedaluwarsa hari ini (`expired_date >= CURRENT_DATE`) dengan pengurutan menaik berdasarkan `expired_date ASC`. Sistem secara otomatis menguras delapan strip dari *batch* pertama dan mengambil kekurangan dua strip dari *batch* kedua, menghitung nilai HPP rata-rata tertimbang (*weighted average cost*) untuk disimpan pada `sale_details.purchase_price`, serta merekam jejak kuantitas dan HPP masing-masing *batch* secara terpisah ke dalam tabel `sale_detail_batches`. Apabila transaksi penjualan tersebut dibatalkan atau dipindahkan ke *trash*, sistem membaca kembali tabel `sale_detail_batches` untuk mengembalikan delapan strip dan dua strip secara akurat ke masing-masing `product_batches` asalnya, sekaligus mencatat aktivitas pemulihan ke dalam `audit_logs`.

#### 9. Tahap 9: Dokumentasi Kamus Data

Tahap kesembilan menyajikan spesifikasi kamus data (*data dictionary*) secara menyeluruh untuk kedua puluh tabel operasional aktif MediSync yang merinci nama kolom, tipe data fisik beserta ukurannya, aturan keterisian nilai kosong (*nullable*), dan keterangan fungsi setiap atribut.

Tabel 4.1 menyajikan struktur kamus data untuk tabel `branches` yang berfungsi menyimpan informasi identitas cabang apotek.

*Tabel 4.1 Kamus Data Tabel `branches`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik cabang apotek. |
| `name` | `VARCHAR(255)` | Tidak | Nama resmi cabang apotek. |
| `code` | `VARCHAR(255)` | Tidak | *Unique Key*. Kode unik identifikasi cabang (contoh: `APT-01`). |
| `address` | `TEXT` | Ya | Alamat lengkap lokasi fisik cabang apotek. |
| `phone` | `VARCHAR(255)` | Ya | Nomor telepon resmi operasional cabang. |
| `is_active` | `BOOLEAN` | Tidak | Status keaktifan operasional cabang (*default*: `true`). |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.2 menyajikan struktur kamus data untuk tabel `roles` yang mendefinisikan tingkat otorisasi peran pengguna di dalam sistem.

*Tabel 4.2 Kamus Data Tabel `roles`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik peran pengguna. |
| `name` | `VARCHAR(255)` | Tidak | Nama tampilan peran (Pemilik, Apoteker, Kasir). |
| `slug` | `VARCHAR(255)` | Tidak | *Unique Key*. Kode pengenal peran pada *middleware* (`superadmin`, `apoteker`, `kasir`). |
| `description` | `VARCHAR(255)` | Ya | Uraian cakupan hak akses masing-masing peran. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |

Tabel 4.3 menyajikan struktur kamus data untuk tabel `users` yang menyimpan kredensial autentikasi serta profil petugas apotek.

*Tabel 4.3 Kamus Data Tabel `users`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik akun pengguna. |
| `branch_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `branches(id)` (*on delete restrict*). Cabang penempatan kerja. |
| `role_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `roles(id)` (*on delete restrict*). Peran hak akses pengguna. |
| `name` | `VARCHAR(255)` | Tidak | Nama lengkap pengguna atau pegawai apotek. |
| `email` | `VARCHAR(255)` | Tidak | *Unique Key*. Alamat *email* untuk autentikasi masuk sistem. |
| `email_verified_at` | `TIMESTAMP` | Ya | Waktu verifikasi kepemilikan alamat *email*. |
| `password` | `VARCHAR(255)` | Tidak | Kata sandi akun yang tersimpan dalam bentuk *hash*. |
| `phone` | `VARCHAR(255)` | Ya | Nomor telepon aktif pengguna. |
| `is_active` | `BOOLEAN` | Tidak | Status keaktifan akun pengguna (*default*: `true`). |
| `remember_token` | `VARCHAR(100)` | Ya | Token pengingat sesi masuk pengguna. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.4 menyajikan struktur kamus data untuk tabel `audit_logs` yang merekam rekam jejak seluruh perubahan data kritikal.

*Tabel 4.4 Kamus Data Tabel `audit_logs`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik log audit. |
| `user_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `users(id)` (*on delete set null*). Pengguna pelaksana aksi. |
| `module` | `VARCHAR(255)` | Tidak | Nama modul fungsional tempat aktivitas terjadi. |
| `action` | `VARCHAR(255)` | Tidak | Jenis operasi yang dilakukan (`CREATE`, `UPDATE`, `DELETE`, `RESTORE`). |
| `description` | `TEXT` | Tidak | Narasi detail aktivitas dan nilai perubahan yang dicatat. |
| `ip_address` | `VARCHAR(255)` | Ya | Alamat protokol jaringan perangkat pengguna saat bertransaksi. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pencatatan kejadian audit. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan rekaman audit. |

Tabel 4.5 menyajikan struktur kamus data untuk tabel `location_types` yang mengelola referensi klasifikasi zona penyimpanan obat.

*Tabel 4.5 Kamus Data Tabel `location_types`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik tipe lokasi. |
| `name` | `VARCHAR(255)` | Tidak | Nama tipe lokasi penyimpanan (contoh: Etalase Depan, Gudang Utama). |
| `prefix_code` | `VARCHAR(255)` | Tidak | Kode awalan standar penomoran rak (`ET`, `GD`). |
| `intended_for` | `VARCHAR(255)` | Ya | Keterangan peruntukan operasional area penyimpanan. |
| `description` | `TEXT` | Ya | Deskripsi rinci karakteristik lokasi penyimpanan. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.6 menyajikan struktur kamus data untuk tabel `racks` yang merepresentasikan unit rak atau etalase fisik penempatan obat.

*Tabel 4.6 Kamus Data Tabel `racks`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik rak penyimpanan. |
| `location_type_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `location_types(id)` (*on delete set null*). Tipe zona rak. |
| `branch_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `branches(id)` (*on delete restrict*). Cabang pemilik rak. |
| `code` | `VARCHAR(255)` | Tidak | *Unique Key*. Kode identifikasi unik rak (contoh: `ET-01`, `GD-01`). |
| `name` | `VARCHAR(255)` | Tidak | Nama tampilan unit rak penyimpanan. |
| `description` | `VARCHAR(255)` | Ya | Penjelasan tambahan spesifikasi kelompok obat pada rak. |
| `is_active` | `BOOLEAN` | Tidak | Status keaktifan pemakaian rak (*default*: `true`). |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.7 menyajikan struktur kamus data untuk tabel `supplier_types` yang menyimpan referensi kategori badan usaha pemasok farmasi.

*Tabel 4.7 Kamus Data Tabel `supplier_types`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik tipe pemasok. |
| `name` | `VARCHAR(255)` | Tidak | Nama klasifikasi pemasok (PBF Utama, Distributor Lokal). |
| `prefix_code` | `VARCHAR(10)` | Tidak | Kode awalan standar penomoran pemasok (`PBF`, `LOK`). |
| `description` | `TEXT` | Ya | Uraian cakupan izin dan skala distribusi pemasok. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.8 menyajikan struktur kamus data untuk tabel `suppliers` yang mendokumentasikan mitra perusahaan pemasok obat.

*Tabel 4.8 Kamus Data Tabel `suppliers`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik pemasok. |
| `supplier_type_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `supplier_types(id)` (*on delete restrict*). Kategori pemasok. |
| `code` | `VARCHAR(255)` | Tidak | *Unique Key*. Kode registrasi unik pemasok (contoh: `PBF-01`). |
| `name` | `VARCHAR(255)` | Tidak | Nama resmi perusahaan pemasok atau distributor farmasi. |
| `contact_person` | `VARCHAR(255)` | Ya | Nama perwakilan narahubung pemasok. |
| `phone` | `VARCHAR(255)` | Ya | Nomor telepon pemesanan barang pemasok. |
| `email` | `VARCHAR(255)` | Ya | Alamat *email* korespondensi resmi pemasok. |
| `address` | `TEXT` | Ya | Alamat lengkap kantor atau gudang distribusi pemasok. |
| `is_active` | `BOOLEAN` | Tidak | Status keaktifan kemitraan pemasok (*default*: `true`). |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.9 menyajikan struktur kamus data untuk tabel `medicine_categories` yang menyimpan penggolongan regulasi keamanan obat sesuai ketentuan BPOM.

*Tabel 4.9 Kamus Data Tabel `medicine_categories`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik golongan obat. |
| `name` | `VARCHAR(255)` | Tidak | *Unique Key*. Nama golongan obat (contoh: Obat Bebas, Obat Keras). |
| `description` | `TEXT` | Ya | Penjelasan penandaan dan aturan penyerahan golongan obat. |
| `is_active` | `BOOLEAN` | Tidak | Status keaktifan golongan obat (*default*: `true`). |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |

Tabel 4.10 menyajikan struktur kamus data untuk tabel `medicines` yang menjadi katalog induk seluruh produk sediaan farmasi di apotek.

*Tabel 4.10 Kamus Data Tabel `medicines`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik *master* obat. |
| `medicine_category_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `medicine_categories(id)` (*on delete restrict*). Golongan obat. |
| `supplier_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `suppliers(id)` (*on delete set null*). Pemasok utama obat. |
| `rack_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `racks(id)` (*on delete set null*). Lokasi rak penyimpanan. |
| `sku` | `VARCHAR(255)` | Tidak | *Unique Key*. Kode *Stock Keeping Unit* internal apotek. |
| `barcode` | `VARCHAR(255)` | Ya | *Unique Key*. Kode batang kemasan pabrik untuk pemindaian kasir. |
| `name` | `VARCHAR(255)` | Tidak | Nama dagang atau nama sediaan obat. |
| `stock` | `INTEGER` | Tidak | Total stok aktif hasil sinkronisasi tabel `product_batches` (*default*: `0`). |
| `current_stock` | `INTEGER` | Tidak | Atribut stok berjalan untuk kompatibilitas skema (*default*: `0`). |
| `minimum_stock` | `INTEGER` | Tidak | Atribut batas minimum stok untuk kompatibilitas skema (*default*: `10`). |
| `generic_name` | `VARCHAR(255)` | Ya | Nama kandungan zat aktif generik obat. |
| `dosage_form` | `VARCHAR(255)` | Ya | Bentuk sediaan obat (Tablet, Kaplet, Kapsul, Sirup, Cairan Luar). |
| `dosage_strength` | `VARCHAR(255)` | Ya | Kekuatan takaran dosis sediaan (contoh: `500 mg`, `100 ml`). |
| `requires_prescription` | `BOOLEAN` | Tidak | Penanda kewajiban penebusan menggunakan resep dokter (*default*: `false`). |
| `base_unit` | `VARCHAR(255)` | Tidak | Satuan dasar terkecil pencatatan stok dan transaksi. |
| `selling_price` | `DECIMAL(15,2)` | Tidak | Harga Jual Apotek (HJA) per satuan dasar (*default*: `0`). |
| `min_stock` | `INTEGER` | Tidak | Ambang batas bawah pemicu peringatan stok menipis (*default*: `0`). |
| `max_stock` | `INTEGER` | Ya | Ambang batas kapasitas stok maksimum di apotek. |
| `is_active` | `BOOLEAN` | Tidak | Status ketersediaan obat pada layanan POS (*default*: `true`). |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.11 menyajikan struktur kamus data untuk tabel `purchases` yang menyimpan informasi kepala (*header*) faktur penerimaan barang dari pemasok.

*Tabel 4.11 Kamus Data Tabel `purchases`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik faktur pembelian. |
| `internal_receipt_number` | `VARCHAR(255)` | Tidak | *Unique Key*. Nomor tanda terima barang internal apotek. |
| `invoice_number` | `VARCHAR(255)` | Tidak | *Unique Key*. Nomor faktur resmi dari pemasok PBF. |
| `supplier_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `suppliers(id)` (*on delete restrict*). Pemasok pengirim barang. |
| `user_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `users(id)`. Petugas apoteker pencatat faktur. |
| `purchase_date` | `DATE` | Tidak | Tanggal penerbitan atau penerimaan faktur pembelian. |
| `total_amount` | `DECIMAL(15,2)` | Tidak | Nilai akumulasi tagihan seluruh item faktur (*default*: `0`). |
| `status` | `ENUM` | Tidak | Status dokumen pembelian (`draft`, `completed`, `cancelled`; *default*: `draft`). |
| `notes` | `TEXT` | Ya | Catatan pemeriksaan kondisi fisik penerimaan barang. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.12 menyajikan struktur kamus data untuk tabel `purchase_details` yang merinci setiap baris item obat beserta nomor *batch* dan harga beli pada faktur pembelian.

*Tabel 4.12 Kamus Data Tabel `purchase_details`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik rincian pembelian. |
| `purchase_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `purchases(id)` (*on delete cascade*). Induk faktur pembelian. |
| `medicine_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `medicines(id)` (*on delete restrict*). Obat yang dibeli. |
| `batch_number` | `VARCHAR(255)` | Tidak | Nomor produksi *batch* dari pabrik farmasi. |
| `expired_date` | `DATE` | Tidak | Tanggal kedaluwarsa yang tertera pada kemasan *batch* obat. |
| `quantity` | `INTEGER` | Tidak | Kuantitas satuan dasar obat yang diterima. |
| `purchase_price` | `DECIMAL(15,2)` | Tidak | Harga beli satuan dasar atau HPP per unit. |
| `subtotal` | `DECIMAL(15,2)` | Tidak | Nilai total baris item (`quantity` dikalikan `purchase_price`). |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.13 menyajikan struktur kamus data untuk tabel `product_batches` yang menjadi inti pengendalian saldo persediaan per *batch* dan pengurutan prioritas FEFO.

*Tabel 4.13 Kamus Data Tabel `product_batches`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik *batch* persediaan obat. |
| `medicine_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `medicines(id)` (*on delete cascade*). *Master* obat terkait. |
| `purchase_detail_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `purchase_details(id)` (*on delete set null*). Sumber item pembelian. |
| `batch_number` | `VARCHAR(255)` | Tidak | Kode *batch* produksi obat untuk pelacakan fisik di rak. |
| `stock_quantity` | `INTEGER` | Tidak | Sisa kuantitas stok aktual yang tersedia pada *batch* ini. |
| `expired_date` | `DATE` | Tidak | Tanggal kedaluwarsa penentu urutan prioritas keluar stok FEFO. |
| `purchase_price` | `DECIMAL(15,2)` | Tidak | Nilai HPP per unit pada *batch* terkait (*default*: `0`). |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman *batch*. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan saldo stok *batch*. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.14 menyajikan struktur kamus data untuk tabel `stock_adjustments` yang mendokumentasikan riwayat *stock opname* dan koreksi selisih persediaan fisik.

*Tabel 4.14 Kamus Data Tabel `stock_adjustments`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik penyesuaian stok. |
| `medicine_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `medicines(id)` (*on delete cascade*). Obat yang diaudit. |
| `product_batch_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `product_batches(id)` (*on delete cascade*). *Batch* fisik yang disesuaikan. |
| `user_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `users(id)` (*on delete cascade*). Petugas pemeriksa stok. |
| `system_stock` | `INTEGER` | Tidak | Kuantitas stok menurut catatan sistem sebelum koreksi dilakukan. |
| `actual_stock` | `INTEGER` | Tidak | Kuantitas stok nyata hasil penghitungan fisik di lapangan. |
| `difference` | `INTEGER` | Tidak | Nilai selisih stok (`actual_stock` dikurangi `system_stock`). |
| `type` | `ENUM` | Tidak | Kategori penyebab selisih (`DAMAGE`, `EXPIRED`, `LOST`, `CORRECTION`). |
| `notes` | `TEXT` | Ya | Keterangan rinci alasan dilakukannya penyesuaian stok. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pelaksanaan penyesuaian stok. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.15 menyajikan struktur kamus data untuk tabel `prescriptions` yang menyimpan dokumen induk penerimaan resep dokter dari pasien.

*Tabel 4.15 Kamus Data Tabel `prescriptions`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik resep dokter. |
| `prescription_number` | `VARCHAR(255)` | Tidak | *Unique Key*. Nomor registrasi resep pada sistem MediSync. |
| `patient_name` | `VARCHAR(255)` | Tidak | Nama pasien penerima layanan resep. |
| `doctor_name` | `VARCHAR(255)` | Tidak | Nama dokter penulis resep beserta gelar spesialisasi. |
| `prescription_date` | `DATE` | Tidak | Tanggal penulisan lembar resep oleh dokter. |
| `status` | `ENUM` | Tidak | Status pelayanan resep (`DRAFT`, `DISPENSED`; *default*: `DRAFT`). |
| `notes` | `TEXT` | Ya | Catatan klinis atau farmasetis tambahan dari apoteker. |
| `attachment` | `VARCHAR(255)` | Ya | Jalur penyimpanan berkas foto atau pindaian lembar resep fisik. |
| `user_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `users(id)`. Petugas pencatat resep masuk. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.16 menyajikan struktur kamus data untuk tabel `prescription_items` yang memuat daftar obat beserta aturan pakai (*signa*) pada suatu resep.

*Tabel 4.16 Kamus Data Tabel `prescription_items`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik rincian item resep. |
| `prescription_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `prescriptions(id)` (*on delete cascade*). Induk dokumen resep. |
| `medicine_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* logis merujuk `medicines(id)`. Obat yang tertulis pada resep. |
| `quantity` | `INTEGER` | Tidak | Jumlah satuan obat yang diresepkan untuk pasien. |
| `signa` | `VARCHAR(255)` | Tidak | Instruksi dosis dan aturan pakai obat pada etiket penyerahan. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.17 menyajikan struktur kamus data untuk tabel `cash_registers` yang mengelola pembukaan, akumulasi metode pembayaran, dan rekonsiliasi penutupan *shift* kasir.

*Tabel 4.17 Kamus Data Tabel `cash_registers`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik sesi *shift* kasir. |
| `user_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `users(id)` (*on delete cascade*). Kasir pemilik sesi *shift*. |
| `opened_at` | `DATETIME` | Tidak | Waktu pembukaan laci kasir saat *shift* dimulai. |
| `closed_at` | `DATETIME` | Ya | Waktu penutupan laci kasir saat *shift* berakhir. |
| `opening_amount` | `DECIMAL(15,2)` | Tidak | Modal uang tunai awal di dalam laci kasir (*default*: `0`). |
| `closing_amount` | `DECIMAL(15,2)` | Ya | Jumlah uang tunai fisik hasil hitung aktual saat tutup *shift*. |
| `system_cash_amount` | `DECIMAL(15,2)` | Tidak | Total penjualan tunai bersih tercatat oleh sistem selama *shift* (*default*: `0`). |
| `system_qris_amount` | `DECIMAL(15,2)` | Tidak | Total pembayaran melalui kanal QRIS selama *shift* (*default*: `0`). |
| `system_transfer_amount` | `DECIMAL(15,2)` | Tidak | Total pembayaran melalui *transfer* bank selama *shift* (*default*: `0`). |
| `expected_cash_amount` | `DECIMAL(15,2)` | Ya | Saldo kas seharusnya di laci (`opening_amount` ditambah `system_cash_amount`). |
| `cash_difference` | `DECIMAL(15,2)` | Ya | Selisih uang fisik terhadap saldo kas seharusnya (`closing_amount` dikurangi `expected_cash_amount`). |
| `notes` | `TEXT` | Ya | Catatan klarifikasi kasir saat penutupan *shift*. |
| `status` | `ENUM` | Tidak | Status keberlangsungan *shift* (`open`, `closed`; *default*: `open`). |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |

Tabel 4.18 menyajikan struktur kamus data untuk tabel `sales` yang menyimpan dokumen kepala (*header*) transaksi penjualan kasir POS beserta rincian kanal pembayarannya.

*Tabel 4.18 Kamus Data Tabel `sales`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik transaksi penjualan. |
| `invoice_number` | `VARCHAR(255)` | Tidak | *Unique Key*. Nomor struk bukti pembayaran kasir. |
| `user_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `users(id)` (*on delete restrict*). Kasir pelayan transaksi. |
| `cash_register_id` | `BIGINT UNSIGNED` | Ya | *Foreign Key* merujuk `cash_registers(id)` (*on delete set null*). Sesi *shift* aktif terkait. |
| `sale_date` | `DATETIME` | Tidak | Tanggal dan jam eksekusi transaksi penjualan. |
| `subtotal_amount` | `DECIMAL(15,2)` | Tidak | Total nilai barang sebelum dikurangi potongan harga. |
| `discount_amount` | `DECIMAL(15,2)` | Tidak | Nilai potongan harga pada transaksi (*default*: `0`). |
| `total_amount` | `DECIMAL(15,2)` | Tidak | Nilai tagihan akhir yang dibebankan kepada pembeli. |
| `status` | `VARCHAR(20)` | Tidak | Status penyelesaian struk penjualan (*default*: `COMPLETED`). |
| `paid_amount` | `DECIMAL(15,2)` | Tidak | Jumlah nominal pembayaran yang diterima dari pembeli. |
| `change_amount` | `DECIMAL(15,2)` | Tidak | Jumlah uang kembalian yang diserahkan kepada pembeli. |
| `payment_method` | `VARCHAR(255)` | Tidak | Metode pembayaran transaksi (`Cash`, `QRIS`, `Transfer`). |
| `cash_amount` | `DECIMAL(15,2)` | Ya | Porsi penerimaan tunai bersih sesudah dikurangi kembalian. |
| `qris_amount` | `DECIMAL(15,2)` | Ya | Porsi penerimaan non-tunai melalui pembayaran QRIS. |
| `transfer_amount` | `DECIMAL(15,2)` | Ya | Porsi penerimaan non-tunai melalui *transfer* bank. |
| `customer_name` | `VARCHAR(255)` | Ya | Nama pembeli umum atau nama pasien penebus resep. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.19 menyajikan struktur kamus data untuk tabel `sale_details` yang merekam setiap item obat yang terjual pada satu struk beserta HPP rata-rata tertimbangnya.

*Tabel 4.19 Kamus Data Tabel `sale_details`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik rincian penjualan. |
| `sale_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `sales(id)` (*on delete cascade*). Induk transaksi penjualan. |
| `medicine_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `medicines(id)` (*on delete restrict*). Obat yang diserahkan. |
| `batch_number` | `VARCHAR(255)` | Tidak | Kode *batch* prioritas utama hasil penentuan algoritma FEFO. |
| `quantity` | `INTEGER` | Tidak | Kuantitas satuan dasar obat yang terjual. |
| `selling_price` | `DECIMAL(15,2)` | Tidak | Harga jual satuan obat pada saat transaksi dilakukan. |
| `purchase_price` | `DECIMAL(15,2)` | Tidak | Nilai HPP per unit hasil perhitungan rata-rata tertimbang FEFO (*default*: `0`). |
| `subtotal` | `DECIMAL(15,2)` | Tidak | Nilai total baris penjualan (`quantity` dikalikan `selling_price`). |
| `created_at` | `TIMESTAMP` | Ya | Waktu pembuatan rekaman data. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan terakhir rekaman data. |
| `deleted_at` | `TIMESTAMP` | Ya | Penanda waktu penghapusan semu (*soft deletes*). |

Tabel 4.20 menyajikan struktur kamus data untuk tabel `sale_detail_batches` yang mencatat rincian pemotongan stok lintas-*batch* guna menjamin ketepatan HPP serta akurasi pengembalian stok saat pembatalan transaksi.

*Tabel 4.20 Kamus Data Tabel `sale_detail_batches`*

| Nama Kolom | Tipe Data | *Nullable* | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | Tidak | *Primary Key*, *Auto Increment*. Identitas unik alokasi *batch* penjualan. |
| `sale_detail_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `sale_details(id)` (*on delete cascade*). Rincian item penjualan terkait. |
| `product_batch_id` | `BIGINT UNSIGNED` | Tidak | *Foreign Key* merujuk `product_batches(id)` (*on delete cascade*). *Batch* fisik yang terpotong. |
| `quantity` | `INTEGER` | Tidak | Jumlah unit spesifik yang dikurangi dari *batch* tersebut. |
| `purchase_price` | `DECIMAL(15,2)` | Tidak | HPP historis *batch* terkait pada saat pemotongan berlangsung. |
| `created_at` | `TIMESTAMP` | Ya | Waktu pencatatan pemotongan *batch*. |
| `updated_at` | `TIMESTAMP` | Ya | Waktu pembaruan rekaman alokasi *batch*. |
