# PROJECT CONTEXT: MEDISYNC (MAGANG & SKRIPSI)

> Sinkronisasi Terakhir: Desember 2026 | Sumber: `routes/web.php`, `config/services.php`, `config/medisync.php`, `database/migrations/` (53 migrasi), `app/`, `tests/`, dan `docs/`.

## 1. Identitas Proyek & Tech Stack
- **Penulis:** Teguh Randi Angginta (NIM: 2023573010063, Prodi Teknik Informatika, Politeknik Negeri Lhokseumawe).
- **Mitra Magang:** CV. Tri Nusa Teknologi (Kota Langsa) | Direktur & Pembimbing Lapangan: Tri Purnomo Aji, S.Kom.
- **Pemisahan Lingkup Akademik:**
  - **Laporan Magang (Sistem Inti):** Master Referensi & Katalog Obat, Pembelian PBF + Konversi Satuan, Manajemen Batch & FEFO, Stock Opname & Retur PBF, Layanan Resep (Copy Resep & Etiket), POS & Rekonsiliasi Shift Kasir, Pembukuan/Kartu Stok, serta Audit Trail.
  - **Skripsi (AI Engineering & Evaluasi Kuantitatif):** Modul **AI Document Extraction (Image-to-Form Auto-Fill)** berbasis inferensi lokal Ollama pada foto Faktur Pembelian PBF dan Resep Dokter, terintegrasi validasi FEFO dan *Human-in-the-Loop* (HITL) *verification* (`ai_document_extractions`).
- **Tech Stack Utama:**
  - **Backend:** Laravel 12.x, PHP 8.3 (Laragon Windows x64), Inertia.js Adapter (`^2.0`), Laravel Breeze + Custom `RoleMiddleware` (`superadmin`, `apoteker`, `kasir`), `barryvdh/laravel-dompdf` (`^3.1`), `maatwebsite/excel` (`^4.0`), `tightenco/ziggy` (`^2.0`).
  - **Frontend:** React 18.2 (`@inertiajs/react` `^2.0`), Vite 7, Tailwind CSS 3 (`class`-based Light/Dark mode), `@headlessui/react`, `recharts`, `html5-qrcode`, `react-phone-number-input`.
  - **Database:** PostgreSQL (`pgsql`, pencarian *case-insensitive* `ilike`, *partial unique index* shift aktif, presisi moneter `decimal(15,2)`); SQLite `:memory:` untuk eksekusi cepat PHPUnit.
- **Struktur Layanan Inti (`app/Services/` & `app/Repositories/`):**
  - `InventoryService`, `BatchStatusService`, `BatchQuarantineService`, `PurchaseUnitConverter`, `PosCheckoutService`, `PosSymptomSearchService`, `PrescriptionDispensingService`, `PrescriptionCopyService`, `ReportService`, `ReportAiInsightService`, `AlertService`, `DocumentExtractionService`.
  - Sub-modul `app/Services/AI/`: `OllamaVisionClient`, `ImageCompressor`, `ExtractionSchemas`.
  - Repositories: `AiDocumentExtractionRepository`, `MedicineMatchingRepository`, `PrescriptionRepository`.

## 2. Arsitektur AI Lokal Ollama (`config/services.php`)
- **Self-Hosted Endpoint:** `OLLAMA_BASE_URL` (default `http://127.0.0.1:11434/api/chat`), dilindungi SSRF *host allowlist* (`127.0.0.1`, `localhost`, `::1`, `host.docker.internal`, `ollama`), `temperature: 0` (ekstraksi dokumen), output dipaksa mengikuti JSON Schema ketat (`format`).
- **Smart Model Routing & Model Switcher:**
  - **Scan Faktur PBF (`purchase_invoice`):** Default `qwen2.5vl:3b` (`vision_invoice_model`), kompresi pra-inferensi maks `1024px` JPEG `q78` (`ImageCompressor`).
  - **Cek & Ekstraksi Resep (`prescription_check`):** Default `qwen2.5vl:7b` (`vision_prescription_model`), kompresi maks `1536px` JPEG `q88`. Mendukung **UI Switcher `qwen2.5vl:3b` / `qwen2.5vl:7b`** (divalidasi ketat terhadap `allowed_vision_models`).
  - **Cari Gejala POS & Analisis Bisnis Laporan:** Menggunakan model teks `qwen2.5:3b` (`text_model`).
    - *POS Smart Search* (`/api/pos/smart-search`): Memetakan keluhan pasien ke zat aktif/obat layak jual FEFO (> 30 hari) + rekomendasi edukasi alternatif, dilengkapi *fallback* kamus gejala klinis lokal (`PosSymptomSearchService`) saat Ollama *offline*.
    - *Analisis Bisnis Laporan* (`/reports/ai-insight`, khusus `superadmin`): Menganalisis omzet, HPP, laba bersih, margin, jumlah obat stok menipis, dan nilai risiko batch kritis (<= 90 hari) menjadi ringkasan eksekutif, 3–4 rekomendasi aksi, dan `risk_alert`.
- **Cache SHA-256 Terpisah per Mode & Model:**
  - Kunci cache: `'ai_extract:' . hash('sha256', $mode . '|' . $model . '|' . $base64)` dengan TTL default `3600` detik (`from_cache` tercatat di DB; mendukung `forceRefresh`).
  - Pergantian switcher `3b` vs `7b` pada gambar yang sama memiliki ruang cache terpisah sehingga tidak saling menimpa; hanya JSON mentah AI yang di-cache, sedangkan stok layak jual FEFO selalu dihitung *real-time*.
- **Anti-Halusinasi & Evaluasi Kuantitatif HITL:**
  - Pencocokan obat/supplier ke katalog PostgreSQL via `MedicineMatchingRepository` + sanitasi gelar dokter (`dr.`/`drg.`) agar tidak tersalin ke kolom nama pasien.
  - Tabel `ai_document_extractions` menyimpan `model_name`, `from_cache`, `processing_time_ms`, `confidence_score`, `raw_ai_json`, `matched_result_json`, `final_verified_json`, `overall_accuracy`, dan `field_accuracies` (dihitung saat endpoint `/api/ai/extractions/{extraction}/verify` dipanggil).

## 3. Daftar Fitur Aktif Sistem
- **RBAC 3 Peran & Guard Akun:** Hierarki `superadmin` (eksekutif, laporan, user, referensi, audit, *force-delete* trash), `apoteker` (katalog, rak, supplier, pembelian PBF, monitoring batch, opname, edit/hapus resep), dan `kasir` (POS, shift laci kasir, input/tebus resep, cetak ulang struk milik sendiri). Akun `is_active = false` diblokir login & sesinya otomatis diputus.
- **FEFO & Karantina 30 Hari (`config/medisync.php`):**
  - Ambang batas: `min_sellable_days = 30` dan `warning_days = 90`. Status batch: `AMAN` (> 90 hari), `WARNING` (31–90 hari), `BLOCKED` (0–30 hari), `EXPIRED` (< 0 hari).
  - Batch `BLOCKED` dan `EXPIRED` otomatis dikecualikan dari stok layak jual POS serta cek ketersediaan resep AI, dan dapat dieksekusi satu klik lewat **Karantina Batch** (`POST /product-batches/{id}/quarantine` -> stok batch jadi `0`, tercatat atomik di `stock_adjustments` bertipe `EXPIRED` & `audit_logs`).
  - Pemotongan multi-batch `InventoryService::deductStockFEFO()` menggunakan `lockForUpdate()`, menghitung HPP *weighted average*, dan mencatat rincian ke `sale_detail_batches` untuk *rollback* presisi per batch asal saat transaksi dibatalkan/dihapus.
- **Konversi Satuan Pembelian PBF (`PurchaseUnitConverter`):**
  - Mendukung pembelian dalam satuan kemasan besar (mis. `Box` isi `conversion_factor` satuan dasar) ke `medicines.base_unit`: menyimpan `uom`, `conversion_factor`, `base_quantity = qty * faktor` (masuk ke `product_batches`), `base_unit_cost = harga / faktor` (HPP dasar), dan batas atas `MAX_BASE_QUANTITY = 10.000.000`. Dilengkapi *Quick-Add* Obat & Supplier langsung dari form faktur serta cetak bukti PDF.
- **Stock Opname & Retur PBF (`RETURN_PBF`):**
  - Pencarian obat sisi server (`/api/stock-adjustments/medicines`) dengan *wildcard escaping* aman. Mendukung tipe `DAMAGE`, `EXPIRED`, `LOST`, `CORRECTION`, dan **`RETURN_PBF`** (khusus pengurangan stok keluar ke distributor/PBF, menolak selisih positif/nol), lengkap dengan *soft-delete rollback* & *restore re-apply* yang mencegah stok negatif.
- **Layanan Resep, Copy Resep PDF & Cetak Etiket:**
  - Penebusan penuh/parsial di POS (`quantity_dispensed`), **Salinan/Copy Resep PDF A5** (`GET /prescriptions/{prescription}/copy` via `PrescriptionCopyService`) dengan penanda farmasi otomatis (`det`, `det <jumlah>`, `nedet`) + log audit `PRINT`, serta **Cetak Stiker Etiket 50x30mm** (`EtiketPrintModal.jsx`) dengan *HTML escaping* anti-XSS. Lampiran resep disimpan privat (maks 5 MB, disajikan via *authorized controller stream* `nosniff`).
- **POS, Shift Kasir & Pembayaran Terstruktur:**
  - Penguncian satu shift aktif per kasir, dukungan pembayaran tunggal & *split payment* (`cash_amount`, `qris_amount`, `transfer_amount`), kalkulasi otomatis `expected_cash_amount` & `cash_difference` saat tutup shift, serta pembatasan cetak ulang struk per pemilik transaksi (kecuali `superadmin`).
- **Laporan Eksekutif, Kartu Stok & Preview Excel:**
  - Laporan Penjualan, Pembelian, Laba Rugi (HPP riil), Sisa Stok, Kalender Rincian Harian, dan **Buku Besar Kartu Stok (*Stock Ledger*)**. Dilengkapi **Pratinjau Lembar Kerja Excel** di dalam modal (`GET /reports/preview` -> `ExcelPreviewSheet.jsx`) sebelum mengunduh `.xlsx` atau cetak PDF.
- **Upload & Crop Foto Profil 5 MB:**
  - Pemotongan interaktif rasio 1:1 (zoom `1x–3x` & geser kanvas ke resolusi tajam `512x512 px` via `AvatarCropModal.jsx`), validasi `jpg,jpeg,png,webp` maks `5120 KB` (5 MB), penggantian/penghapusan bersih di storage, serta proteksi penghapusan akun yang sudah memiliki riwayat transaksi/shift.
- **Perbaikan Security Audit (`SecurityAuditFixesTest`):**
  - Rate limiting pada seluruh endpoint sensitif/AI (`api.purchases.scan` `10/m`, `api.prescriptions.analyze` `10/m`, `reports.ai-insight` `10/m`, `api.ai.extract` `15/m`, `api.pos.smart-search` `20/m`, `api.ai.verify` & `prescriptions.copy` `30/m`).
  - Validasi ketat MIME + *magic bytes* gambar (`getimagesizefromstring`), SSRF guard host Ollama, penyensoran API key & penyembunyian pesan `QueryException`/SQL mentah dari klien (`502` generik), larangan `kasir` mengedit/menghapus resep, pembatasan kolom `user:id,name` (mencegah kebocoran email/telepon di payload Inertia), penolakan harga beli `<= 0` & *overflow* kuantitas, batas `symptoms <= 300` karakter, serta proteksi verifikasi HITL ganda (`409 Conflict`) dan batas `items <= 100`.

## 4. Status Pengujian & Lokasi Aset Dokumentasi (`docs/`)
- **Status PHPUnit Terakhir (`php artisan test`):**
  - **Total:** **162 test** di **31 file** (`29` Feature + `2` Unit) — **155 passed, 0 failed, 7 skipped** (**798 assertions**).
  - *Catatan:* 7 test pada `PrescriptionOcrMatchingTest` otomatis *skipped* saat memakai driver uji SQLite `:memory:` karena menguji operator spesifik PostgreSQL `ilike` (aktif penuh saat diuji di `pgsql`).
- **Peta Aset Dokumentasi (`docs/`):**
  - `docs/RANCANGAN_ERD_DAN_USECASE_MEDISYNC.md`: Dokumen Bab 4.1 berisi Use Case Diagram RBAC 3 aktor dan perancangan ERD 9 tahap lengkap dengan Kamus Data tabel operasional.
  - `docs/diagrams/`: Sumber Mermaid dan gambar diagram resolusi tinggi (`erd_medisync.mmd/.png/.svg`, `usecase_medisync.mmd/.png/.svg`).
  - `docs/screenshots/`: 19 tangkapan layar antarmuka implementasi aplikasi jadi (`01_login.png` s.d. `19_pengaturan_profil.png`) untuk Bab 4.2.
  - `docs/referensi_jurnal_terverifikasi.md` & `docs/referensi_medisync.ris`: 15 artikel jurnal ilmiah terverifikasi DOI CrossRef (2020–2026) + `docs/jurnal_pdf/` (arsip PDF referensi `01_`–`16_` beserta `STATUS_UNDUH.md`).
  - `docs/Laporan_Magang_TeguhRandiAngginta*.docx`: Naskah dokumen Laporan Magang.

## 5. Aturan Konvensi Wajib (Engineering, UI & Akademik)
- **Modular & Batas Ukuran File (< 150 Baris):** Terapkan *Thin Controller*, *Service Layer* (`app/Services/`), *Repository* (`app/Repositories/`), dan *FormRequest*. Komponen React (`.jsx`) dan Controller baru/hasil refaktor **maksimal 150 baris per file** (pecah ke `Partials/`, `Components/`, `Components/Shared/`, atau custom hooks `use*.js`).
- **Integritas Transaksi & PostgreSQL:** Wajib gunakan `DB::transaction()` dan `lockForUpdate()` untuk setiap mutasi multi-tabel/stok, catat perubahan penting ke `AuditLog::record()`, cegah penghapusan master yang masih berelasi aktif, dan gunakan `ilike` (atau helper *escaped case-insensitive*) pada pencarian teks.
- **UI Light/Dark Mode & Anti-AI Slop:** Wajib mendukung penuh Light (`#F4F7F6` / `#FFFFFF` / `#EAF5F0`) dan Dark Mode (`#151D23` / `#1E272E` / `#212E36`) dengan aksen mint/emerald khas MediSync (`#48CFA4` / `#246A55` / `#67E2B4`), kontras teks tajam, angka tabel `font-mono tabular-nums`, gunakan helper `route()` Ziggy, serta **dilarang keras memakai emoji** sebagai ikon tombol/status (wajib memakai SVG terpusat di `Components/Shared/Icons`).
- **Minimal Diff & Efisiensi Token:** Ubah hanya bagian kode yang relevan tanpa menulis ulang file utuh yang tidak perlu, hindari komentar basa-basi, dan jaga kompatibilitas seluruh test PHPUnit.
- **Tata Tulis Akademik PNL (Khusus Naskah Bab I–V):** Dilarang memakai *bullet point* di dalam paragraf naratif Bab I–V, cetak miring (*italic*) seluruh istilah asing selain nama merek/produk, serta pisahkan tegas Bab 4.1 (Rancangan) dan Bab 4.2 (Implementasi).
