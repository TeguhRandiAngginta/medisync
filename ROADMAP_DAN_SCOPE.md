# MASTER NOTE: ROADMAP MAGANG, PRESENTASI & SKRIPSI MEDISYNC

## 1. CHECKLIST PRESENTASI 1 (MINGGU, 6 DESEMBER 2026 — TARGET 30–40%)
Karena sistem dasar sudah berjalan, fokuskan presentasi pada kestabilan alur inti dan kesiapan arsitektur:
- [ ] **Demo Live Alur Inti (35%):** Login (Role) -> Master Obat & Konversi Satuan -> Input Pembelian (Membuat Batch & Expired Date) -> Transaksi Kasir POS (Membuktikan stok terpotong otomatis dari batch FEFO terdekat).
- [ ] **Bukti Arsitektur Kode:** Tunjukkan struktur folder Laravel (Thin Controller, Service Layer, Repository) dan komponen React modular (<150 baris/file).
- [ ] **Rancangan Database & Sistem:** Tampilkan ERD PostgreSQL dan Use Case Diagram.
- [ ] **Roadmap Menuju 100% (Minggu Depan):** Jelaskan modul yang akan diselesaikan di minggu ke-2: Stock Opname, Laporan Keuangan/Stok, dan Fitur AI Auto-Fill (Ekstraksi Foto Faktur & Resep ke Form).

---

## 2. CHECKLIST PRESENTASI 2 (MINGGU DEPAN — TARGET 100% PROJEK & LAPORAN)
### A. Penyelesaian Sistem (100%)
- [ ] Modul Stock Opname & Penyesuaian Stok (Audit Trail).
- [ ] Modul Laporan (Penjualan, Stok Menipis, Mendekati Kedaluwarsa/Expired).
- [ ] Modul AI Auto-Fill (Upload foto nota faktur / resep -> Ekstraksi JSON via Vision-LLM -> Fuzzy Matching ke tabel `medicines` -> Preview form dengan highlight kuning untuk confidence <85%).
- [ ] Tabel `ai_document_extractions` aktif mencatat waktu proses (ms) dan hasil ekstraksi.

### B. Perbaikan Administratif & Tata Tulis Laporan Magang (Tenggat Kampus: 21 Jan 2027)
- [ ] **Cover:** Hapus kata "JUDUL LAPORAN", pastikan tahun tercantum **2027**.
- [ ] **Lembar Pengesahan:** Urutan tanda tangan Koordinator Magang Prodi (Radhiyatammardhiyyah, S.S.T., M.Sc) lalu Pembimbing Magang Prodi (Hendrawaty, S.T., M.T). Pengesahan perusahaan diisi Direktur **Tri Purnomo Aji, S.Kom**.
- [ ] **Konsistensi Tanggal & Nama:** Ubah semua tahun "4 Januari 2026" di Lembar Penilaian & Kata Pengantar menjadi **2027**. Ganti "PT. ...." menjadi **CV. Tri Nusa Teknologi**.
- [ ] **Form Bimbingan (Lampiran 6):** Perbaiki jabatan Hendrawaty, S.T., M.T dari "Ketua Program Studi" menjadi **Pembimbing Magang Prodi**.
- [ ] **Logbook:** Tambahkan keterangan libur Hari Raya Natal pada baris #103 (Jumat, 25 Desember 2026) dan gabungkan scan lembar yang sudah bertanda tangan.
- [ ] **Aturan Bab I–V PNL:**
  - Hapus seluruh *bullet point* (`•` atau `-`) di dalam paragraf Bab I–V, ubah menjadi narasi paragraf atau penomoran formal.
  - Cetak miring (*italic*) seluruh istilah bahasa Inggris (kecuali nama produk seperti Laravel, React, PostgreSQL, MediSync).
  - Pisahkan **Bab 4.1 (Full Rancangan: ERD, UML, Wireframe)** dengan **Bab 4.2 (Screenshot Implementasi Aplikasi Jadi)**.
  - Beri paragraf pengantar sebelum setiap gambar/tabel dan rujuk nomornya di dalam teks.

---

## 3. ROADMAP SKRIPSI (SEMPRO & PENELITIAN KUANTITATIF)
- **Topik Portal Kampus:** Application Engineer.
- **Kebaruan (*Novelty*):** Mengatasi lambatnya input manual dan risiko kesalahan human-error pada pencatatan faktur multi-item serta resep apotek menggunakan *Self-Hosted Vision-LLM* + *Fuzzy String Matching* yang terintegrasi langsung dengan alokasi stok FEFO.
- **Skenario Pengujian Kuantitatif (Untuk Bab III & IV Skripsi):**
  1. **Dataset Uji:** 30 foto nota faktur pembelian (berbagai pencahayaan/layout PBF) dan 30 foto resep dokter.
  2. **Metrik 1 — Akurasi Ekstraksi (*Field-Level Accuracy*):** Menghitung persentase kolom yang terisi benar tanpa edit manual (Nama Obat, No. Batch, Expired Date, Qty, Harga, Signa).
  3. **Metrik 2 — Efisiensi Waktu (*Time Reduction*):** Mengukur selisih waktu rata-rata (detik) penginputan 1 dokumen secara manual dibandingkan menggunakan *AI Auto-Fill* + verifikasi.
  4. **Metrik 3 — Kelayakan Pengguna (*Usability*):** Kuesioner *System Usability Scale* (SUS) kepada apoteker, kasir, dan staf gudang.