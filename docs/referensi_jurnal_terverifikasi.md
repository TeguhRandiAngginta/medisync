# Referensi Jurnal Ilmiah Terverifikasi — MediSync (2020–2026)

Dokumen ini memuat **15 artikel jurnal ilmiah asli** (rentang terbitan **2020–2026**) yang seluruh metadatanya diekstrak secara langsung melalui REST API resmi CrossRef (`https://api.crossref.org/works`) dan telah diverifikasi status resolusi aktifnya melalui peladen *handle* resmi `https://doi.org`. Referensi disusun untuk mendukung **Bab II (Landasan Teori)** dan **Daftar Pustaka** Laporan Magang serta Skripsi sistem informasi manajemen apotek **MediSync**.

---

## Ringkasan Distribusi Topik

| No. Topik | Fokus Kajian Landasan Teori | Jumlah Jurnal | Rentang Tahun |
| :---: | :--- | :---: | :---: |
| 1 | Sistem Informasi Manajemen Apotek / Farmasi Berbasis *Web* | 4 | 2022–2023 |
| 2 | Metode *First Expired First Out* (FEFO) pada Pengendalian Persediaan Obat | 3 | 2025–2026 |
| 3 | Arsitektur *Web* Modern (Laravel, React, PostgreSQL, dan *Role-Based Access Control*) | 3 | 2020–2025 |
| 4 | Pengujian *Black-Box Testing* serta Perancangan UML dan Basis Data | 3 | 2021–2024 |
| 5 | Pemanfaatan *Artificial Intelligence*, *Large Language Model*, dan *Optical Character Recognition* pada Dokumen Medis | 2 | 2025 |
| **Total** | **Seluruh Topik Pendukung MediSync** | **15** | **2020–2026** |

---

## 1. Sistem Informasi Manajemen Apotek / Farmasi Berbasis *Web* (4 Jurnal)

### [Ref-01] Rancang Bangun Sistem Informasi Manajemen Apotek Berbasis Web (Study Kasus : Apotek Aya Farma)
- **Tahun Terbit:** 2023
- **Tautan DOI Terverifikasi:** https://doi.org/10.37859/jst.v10i2.6337
- **Target Resolusi Penerbit:** https://ejurnal.umri.ac.id/index.php/JST/article/view/6337
- **Sitasi APA 7th:**
  > Khulaimi, M., & Syawaludin, M. (2023). Rancang bangun sistem informasi manajemen apotek berbasis web (Study kasus : Apotek Aya Farma). *Jurnal Surya Teknika*, *10*(2), 852–857. https://doi.org/10.37859/jst.v10i2.6337
- **Sitasi IEEE:**
  > [1] M. Khulaimi and M. Syawaludin, "Rancang Bangun Sistem Informasi Manajemen Apotek Berbasis Web (Study Kasus : Apotek Aya Farma)," *Jurnal Surya Teknika*, vol. 10, no. 2, pp. 852–857, 2023, doi: 10.37859/jst.v10i2.6337.
- **Relevansi dengan MediSync:** Penelitian ini merumuskan alur bisnis inti pengelolaan apotek berbasis *web* yang mencakup manajemen katalog obat, pengadaan dari distributor, transaksi penjualan kepada konsumen, hingga rekapitulasi laporan bagi apoteker pengelola. Arsitektur fungsional tersebut selaras secara langsung dengan cakupan sistem inti MediSync pada modul *master data*, pembelian PBF, dan pembukuan.

### [Ref-02] Perancangan Sistem Informasi Penjualan Pada Apotek Mitra Sehat Berbasis Web
- **Tahun Terbit:** 2023
- **Tautan DOI Terverifikasi:** https://doi.org/10.33998/jms.2023.3.1.787
- **Target Resolusi Penerbit:** https://ejournal.unama.ac.id/index.php/jms/article/view/787
- **Sitasi APA 7th:**
  > Rahmadani, T., Haris, A., & Hendri. (2023). Perancangan sistem informasi penjualan pada Apotek Mitra Sehat berbasis web. *Jurnal Manajemen Teknologi dan Sistem Informasi (JMS)*, *3*(1), 303–312. https://doi.org/10.33998/jms.2023.3.1.787
- **Sitasi IEEE:**
  > [2] T. Rahmadani, A. Haris, and Hendri, "Perancangan Sistem Informasi Penjualan Pada Apotek Mitra Sehat Berbasis Web," *Jurnal Manajemen Teknologi dan Sistem Informasi (JMS)*, vol. 3, no. 1, pp. 303–312, 2023, doi: 10.33998/jms.2023.3.1.787.
- **Relevansi dengan MediSync:** Artikel ini mengkaji penyelesaian masalah selisih pencatatan fisik dengan kartu stok serta keterlambatan penyusunan laporan transaksi melalui digitalisasi penjualan apotek berbasis *web*. Temuan tersebut mendukung landasan urgensi modul *Point of Sale* (POS) dan kartu stok otomatis (*stock ledger*) pada MediSync.

### [Ref-03] Sistem Informasi Pengolahan Penjualan dan Persediaan Obat pada Apotek Fifa
- **Tahun Terbit:** 2023
- **Tautan DOI Terverifikasi:** https://doi.org/10.30998/jrami.v4i02.5395
- **Target Resolusi Penerbit:** https://jim.unindra.ac.id/index.php/jrami/article/view/5395
- **Sitasi APA 7th:**
  > Perdana, G., Cahyo, A., & Awaludin, A. A. R. (2023). Sistem informasi pengolahan penjualan dan persediaan obat pada Apotek Fifa. *Jurnal Riset dan Aplikasi Mahasiswa Informatika (JRAMI)*, *4*(02), 203–210. https://doi.org/10.30998/jrami.v4i02.5395
- **Sitasi IEEE:**
  > [3] G. Perdana, A. Cahyo, and A. A. R. Awaludin, "Sistem Informasi Pengolahan Penjualan dan Persediaan Obat pada Apotek Fifa," *Jurnal Riset dan Aplikasi Mahasiswa Informatika (JRAMI)*, vol. 4, no. 02, pp. 203–210, 2023, doi: 10.30998/jrami.v4i02.5395.
- **Relevansi dengan MediSync:** Studi ini menekankan integrasi antara pencatatan transaksi penjualan harian dan mutasi persediaan obat dengan pembatasan hak akses pengguna sesuai wewenang operasional di apotek. Konsep ini mendasari keterkaitan langsung antara transaksi kasir, pemotongan stok *real-time*, dan pemisahan peran operator pada MediSync.

### [Ref-04] Analisis dan Perancangan Sistem Informasi Penjualan dan Pengelolaan Persediaan Obat pada Apotek
- **Tahun Terbit:** 2022
- **Tautan DOI Terverifikasi:** https://doi.org/10.35889/jutisi.v11i2.931
- **Target Resolusi Penerbit:** http://ojs.stmik-banjarbaru.ac.id/index.php/jutisi/article/view/931
- **Sitasi APA 7th:**
  > Artarini, N. K., Estiyanti, N. M., & Paramitha, A. A. I. I. (2022). Analisis dan perancagan sistem informasi penjualan dan pengelolaan persediaan obat pada apotek. *Jutisi: Jurnal Ilmiah Teknik Informatika dan Sistem Informasi*, *11*(2), 423. https://doi.org/10.35889/jutisi.v11i2.931
- **Sitasi IEEE:**
  > [4] N. K. Artarini, N. M. Estiyanti, and A. A. I. I. Paramitha, "Analisis Dan Perancagan Sistem Informasi Penjualan dan Pengelolaan Persediaan Obat Pada Apotek," *Jutisi: Jurnal Ilmiah Teknik Informatika dan Sistem Informasi*, vol. 11, no. 2, p. 423, 2022, doi: 10.35889/jutisi.v11i2.931.
- **Relevansi dengan MediSync:** Jurnal ini menjabarkan tahapan elisitasi kebutuhan dan pemodelan sistem penjualan serta pengendalian inventaris farmasi secara terstruktur untuk menekan inefisiensi pelaporan manajerial. Kerangka analisis kebutuhan tersebut memperkuat metodologi perancangan proses bisnis pengadaan dan distribusi obat di MediSync.

---

## 2. Metode *First Expired First Out* (FEFO) pada Pengendalian Persediaan Obat (3 Jurnal)

### [Ref-05] Sistem Informasi Manajemen Persediaan Obat di Apotek Jekulo Menggunakan Metode FEFO dan ROP
- **Tahun Terbit:** 2025
- **Tautan DOI Terverifikasi:** https://doi.org/10.58794/jekin.v5i2.1618
- **Target Resolusi Penerbit:** https://rumahjurnal.or.id/index.php/JEKIN/article/view/1618
- **Sitasi APA 7th:**
  > Evykasari, N. P., Darmanto, E., & Muzid, S. (2025). Sistem informasi manajemen persediaan obat di Apotek Jekulo menggunakan metode FEFO dan ROP. *JEKIN - Jurnal Teknik Informatika*, *5*(2), 936–949. https://doi.org/10.58794/jekin.v5i2.1618
- **Sitasi IEEE:**
  > [5] N. P. Evykasari, E. Darmanto, and S. Muzid, "Sistem Informasi Manajemen Persediaan Obat di Apotek Jekulo Menggunakan Metode FEFO dan ROP," *JEKIN - Jurnal Teknik Informatika*, vol. 5, no. 2, pp. 936–949, 2025, doi: 10.58794/jekin.v5i2.1618.
- **Relevansi dengan MediSync:** Penelitian ini membuktikan keunggulan metode *First Expired First Out* (FEFO) dibanding *First In First Out* (FIFO) dalam memprioritaskan pengeluaran *batch* obat berdasarkan tanggal kedaluwarsa terdekat disertai indikator batas stok minimum. Mekanisme tersebut identik dengan cara kerja `InventoryService::deductStockFEFO()` dan peringatan stok menipis (`min_stock`) pada MediSync.

### [Ref-06] Perancangan Sistem Informasi Notifikasi Kadaluwarsa Obat pada Apotek Berkah Jaya dengan Metode First Expired First Out (FEFO)
- **Tahun Terbit:** 2025
- **Tautan DOI Terverifikasi:** https://doi.org/10.24127/jmsi.v7i1.10382
- **Target Resolusi Penerbit:** https://scholar.ummetro.ac.id/index.php/JMSI/article/view/10382
- **Sitasi APA 7th:**
  > Br Karo, Y. Y., & Lubis, F. R. (2025). Perancangan sistem informasi notifikasi kadaluwarsa obat pada Apotek Berkah Jaya dengan metode First Expired First Out (FEFO). *Jurnal Mahasiswa Sistem Informasi (JMSI)*, *7*(1), 49–59. https://doi.org/10.24127/jmsi.v7i1.10382
- **Sitasi IEEE:**
  > [6] Y. Y. Br Karo and F. R. Lubis, "Perancangan Sistem Informasi Notifikasi Kadaluwarsa Obat pada Apotek Berkah Jaya dengan Metode First Expired First Out (FEFO)," *Jurnal Mahasiswa Sistem Informasi (JMSI)*, vol. 7, no. 1, pp. 49–59, 2025, doi: 10.24127/jmsi.v7i1.10382.
- **Relevansi dengan MediSync:** Artikel ini merancang sistem peringatan dini masa kedaluwarsa obat berbasis metode FEFO untuk mencegah kerugian finansial dan menjamin keamanan sediaan farmasi bagi pasien. Landasan ini mendukung penuh fitur *Monitoring Batch* & Kedaluwarsa (`AlertService`) di MediSync yang mengklasifikasikan *batch* kritis dan memblokir penjualan *batch* berumur simpan di bawah batas aman.

### [Ref-07] Sistem Informasi Manajemen Stok Obat Berbasis Web Menggunakan Algoritma FEFO pada Apotek Zema
- **Tahun Terbit:** 2026
- **Tautan DOI Terverifikasi:** https://doi.org/10.31849/kej85805
- **Target Resolusi Penerbit:** https://journal.unilak.ac.id/index.php/zn/article/view/33504
- **Sitasi APA 7th:**
  > Purnamasari, P., & Nursamsi, D. R. (2026). Sistem informasi manajemen stok obat berbasis web menggunakan algoritma FEFO pada Apotek Zema. *ZONAsi: Jurnal Sistem Informasi*, *8*(3), 1081–1095. https://doi.org/10.31849/kej85805
- **Sitasi IEEE:**
  > [7] P. Purnamasari and D. R. Nursamsi, "Sistem Informasi Manajemen Stok Obat Berbasis Web Menggunakan Algoritma FEFO pada Apotek Zema," *ZONAsi: Jurnal Sistem Informasi*, vol. 8, no. 3, pp. 1081–1095, 2026, doi: 10.31849/kej85805.
- **Relevansi dengan MediSync:** Jurnal ini menguraikan implementasi algoritmik pengurutan tanggal kedaluwarsa secara *ascending* pada aplikasi *web* apotek untuk menggantikan pencatatan *spreadsheet* manual yang rawan penumpukan obat kedaluwarsa. Logika pengurutan tersebut menjadi rujukan teoretis langsung bagi alokasi pemotongan multi-*batch* otomatis pada transaksi penjualan dan penebusan resep di MediSync.

---

## 3. Arsitektur *Web* Modern Laravel, React, PostgreSQL, dan RBAC (3 Jurnal)

### [Ref-08] Tren dan Praktik Terbaik dalam Pengembangan Web Berbasis API: Kajian Literatur terhadap Framework Laravel dan React
- **Tahun Terbit:** 2025
- **Tautan DOI Terverifikasi:** https://doi.org/10.23969/infomatek.v27i1.25122
- **Target Resolusi Penerbit:** https://journal.unpas.ac.id/index.php/infomatek/article/view/25122
- **Sitasi APA 7th:**
  > Putra, F. P. E., Efendi, R. W., Tamam, A. B., & Pramadi, W. A. (2025). Tren dan praktik terbaik dalam pengembangan web berbasis API: Kajian literatur terhadap framework Laravel dan React. *Infomatek*, *27*(1), 165–178. https://doi.org/10.23969/infomatek.v27i1.25122
- **Sitasi IEEE:**
  > [8] F. P. E. Putra, R. W. Efendi, A. B. Tamam, and W. A. Pramadi, "Tren dan Praktik Terbaik dalam Pengembangan Web Berbasis API : Kajian Literatur terhadap Framework Laravel dan React," *Infomatek*, vol. 27, no. 1, pp. 165–178, 2025, doi: 10.23969/infomatek.v27i1.25122.
- **Relevansi dengan MediSync:** Kajian literatur sistematis ini menganalisis keunggulan kombinasi Laravel pada sisi *backend* dan React pada sisi *frontend* dalam membentuk arsitektur aplikasi *web* yang modular, reaktif, serta mudah dipelihara. Referensi ini memperkuat justifikasi pemilihan tumpukan teknologi Laravel dan React (*Single-Page Application* melalui Inertia.js) pada MediSync.

### [Ref-09] Peningkatan Keamanan Sistem Informasi Berbasis Laravel 12 dengan Rate Limiting dan Role-Based Access Control (RBAC)
- **Tahun Terbit:** 2025
- **Tautan DOI Terverifikasi:** https://doi.org/10.47233/jteksis.v7i3.1976
- **Target Resolusi Penerbit:** https://jurnal.unidha.ac.id/index.php/jteksis/article/view/1976
- **Sitasi APA 7th:**
  > Mary, T., & Febriyani, N. (2025). Peningkatan keamanan sistem informasi berbasis Laravel 12 dengan rate limiting dan Role-Based Access Control (RBAC). *Jurnal Teknologi dan Sistem Informasi Bisnis*, *7*(3), 473–481. https://doi.org/10.47233/jteksis.v7i3.1976
- **Sitasi IEEE:**
  > [9] T. Mary and N. Febriyani, "Peningkatan Keamanan Sistem Informasi Berbasis Laravel 12 dengan Rate Limiting dan Role-Based Access Control (RBAC)," *Jurnal Teknologi dan Sistem Informasi Bisnis*, vol. 7, no. 3, pp. 473–481, 2025, doi: 10.47233/jteksis.v7i3.1976.
- **Relevansi dengan MediSync:** Penelitian ini membahas secara spesifik penerapan *Role-Based Access Control* (RBAC) dan *rate limiting* pada Laravel 12 untuk mengamankan *endpoint* sistem informasi serta membatasi hak akses berdasarkan peran pengguna. Kajian ini sangat relevan karena MediSync dibangun di atas Laravel 12 dengan proteksi `RoleMiddleware` (`superadmin`, `apoteker`, `kasir`) serta pembatasan laju permintaan (*throttle*) pada rute sensitif.

### [Ref-10] Performance Comparison of Relational Databases SQL Server, MySQL and PostgreSQL Using a Web Application and the Laravel Framework
- **Tahun Terbit:** 2020
- **Tautan DOI Terverifikasi:** https://doi.org/10.35784/jcsi.2279
- **Target Resolusi Penerbit:** https://ph.pollub.pl/index.php/jcsi/article/view/2279
- **Sitasi APA 7th:**
  > Wodyk, R., & Skublewska-Paszkowska, M. (2020). Performance comparison of relational databases SQL Server, MySQL and PostgreSQL using a web application and the Laravel framework. *Journal of Computer Sciences Institute*, *17*, 358–364. https://doi.org/10.35784/jcsi.2279
- **Sitasi IEEE:**
  > [10] R. Wodyk and M. Skublewska-Paszkowska, "Performance comparison of relational databases SQL Server, MySQL and PostgreSQL using a web application and the Laravel framework," *Journal of Computer Sciences Institute*, vol. 17, pp. 358–364, 2020, doi: 10.35784/jcsi.2279.
- **Relevansi dengan MediSync:** Studi empiris ini mengevaluasi kinerja kueri relasional dan penggabungan tabel (*join*) antara PostgreSQL, MySQL, dan SQL Server pada aplikasi *web* berbasis Laravel. Hasil pengujian tersebut menjadi dasar ilmiah penggunaan PostgreSQL pada MediSync untuk menjaga konsistensi transaksional, integritas kunci asing, dan performa kueri analitik stok maupun keuangan.

---

## 4. Pengujian *Black-Box Testing* serta Perancangan UML dan ERD (3 Jurnal)

### [Ref-11] Perancangan Sistem Informasi Apotek Qamarul Huda Menggunakan Unified Modeling Language (UML)
- **Tahun Terbit:** 2021
- **Tautan DOI Terverifikasi:** https://doi.org/10.37824/jkqh.v9i2.2021.309
- **Target Resolusi Penerbit:** https://jkqh.uniqhba.ac.id/index.php/kesehatan/article/view/309
- **Sitasi APA 7th:**
  > Ardhana, V. Y. P. (2021). Perancangan sistem informasi Apotek Qamarul Huda menggunakan Unified Modeling Language (UML). *Jurnal Kesehatan Qamarul Huda*, *9*(2), 115–119. https://doi.org/10.37824/jkqh.v9i2.2021.309
- **Sitasi IEEE:**
  > [11] V. Y. P. Ardhana, "Perancangan Sistem Informasi Apotek Qamarul Huda Menggunakan Unified Modeling Language (UML)," *Jurnal Kesehatan Qamarul Huda*, vol. 9, no. 2, pp. 115–119, 2021, doi: 10.37824/jkqh.v9i2.2021.309.
- **Relevansi dengan MediSync:** Artikel ini memodelkan kebutuhan fungsional dan struktur data sistem informasi apotek ke dalam diagram *Unified Modeling Language* (UML) serta rancangan relasi tabel basis data (*Entity Relationship Diagram*). Metodologi pemodelan visual tersebut menjadi acuan penyusunan *Use Case Diagram*, *Activity Diagram*, dan ERD pada Bab IV rancangan sistem MediSync.

### [Ref-12] Pengujian Aplikasi Sistem Informasi Akademik Berbasis Web Menggunakan Metode Black Box Testing Equivalence Partitioning
- **Tahun Terbit:** 2022
- **Tautan DOI Terverifikasi:** https://doi.org/10.32493/jtsi.v5i2.17561
- **Target Resolusi Penerbit:** http://openjournal.unpam.ac.id/index.php/JTSI/article/view/17561
- **Sitasi APA 7th:**
  > Wulandari, A. S., Saepudin, A., Kinanti, M. P., Sudesi, Z., Saifudin, A., & Yulianti. (2022). Pengujian aplikasi sistem informasi akademik berbasis web menggunakan metode Black Box Testing Equivalence Partitioning. *Jurnal Teknologi Sistem Informasi dan Aplikasi*, *5*(2), 102. https://doi.org/10.32493/jtsi.v5i2.17561
- **Sitasi IEEE:**
  > [12] A. S. Wulandari, A. Saepudin, M. P. Kinanti, Z. Sudesi, A. Saifudin, and Yulianti, "Pengujian Aplikasi Sistem Informasi Akademik Berbasis Web Menggunakan Metode Black Box Testing Equivalence Partitioning," *Jurnal Teknologi Sistem Informasi dan Aplikasi*, vol. 5, no. 2, p. 102, 2022, doi: 10.32493/jtsi.v5i2.17561.
- **Relevansi dengan MediSync:** Penelitian ini menunjukkan efektivitas teknik *Equivalence Partitioning* pada *Black-Box Testing* dalam menemukan cacat validasi masukan formulir aplikasi *web* melalui pembagian kelas data valid dan tidak valid. Teknik ini diterapkan langsung untuk menguji validasi formulir katalog obat, penerimaan faktur pembelian, dan *checkout* kasir pada MediSync.

### [Ref-13] Equivalence Partitioning dan Boundary Value Analysis dalam Black Box Testing pada Platform E-Commerce Berbasis Web di Lima Benua
- **Tahun Terbit:** 2024
- **Tautan DOI Terverifikasi:** https://doi.org/10.36040/jati.v8i3.9673
- **Target Resolusi Penerbit:** https://ejournal.itn.ac.id/index.php/jati/article/view/9673
- **Sitasi APA 7th:**
  > Fadhilasari, A., Wahanani, H. E., & Akbar, F. A. (2024). Equivalence Partitioning dan Boundary Value Analysis dalam Black Box Testing pada platform e-commerce berbasis web di Lima Benua. *JATI (Jurnal Mahasiswa Teknik Informatika)*, *8*(3), 3362–3367. https://doi.org/10.36040/jati.v8i3.9673
- **Sitasi IEEE:**
  > [13] A. Fadhilasari, H. E. Wahanani, and F. A. Akbar, "Equivalence Partitioning dan Boundary Value Analysis dalam Black Box Testing pada Platform E-Commerce Berbasis Web di Lima Benua," *JATI (Jurnal Mahasiswa Teknik Informatika)*, vol. 8, no. 3, pp. 3362–3367, 2024, doi: 10.36040/jati.v8i3.9673.
- **Relevansi dengan MediSync:** Jurnal ini memadukan *Equivalence Partitioning* dengan *Boundary Value Analysis* untuk menguji batas nilai numerik dan skenario transaksi pada sistem niaga berbasis *web*. Pendekatan batas nilai tersebut sangat tepat dijadikan landasan pengujian kuantitas stok, ambang hari kedaluwarsa FEFO, serta rekonsiliasi nominal pembukaan dan penutupan *shift* kasir di MediSync.

---

## 5. Pemanfaatan AI, *Vision-LLM*, dan OCR untuk Ekstraksi Dokumen Medis (2 Jurnal)

### [Ref-14] Enhancing Optical Character Recognition (OCR) Accuracy in Healthcare Prescription Processing Using Artificial Neural Networks
- **Tahun Terbit:** 2025
- **Tautan DOI Terverifikasi:** https://doi.org/10.24018/ejai.2025.4.6.79
- **Target Resolusi Penerbit:** https://eu-opensci.org/index.php/ejai/article/view/1079
- **Sitasi APA 7th:**
  > Gudi, S. R. (2025). Enhancing Optical Character Recognition (OCR) accuracy in healthcare prescription processing using artificial neural networks. *European Journal of Artificial Intelligence and Machine Learning*, *4*(6), 1–6. https://doi.org/10.24018/ejai.2025.4.6.79
- **Sitasi IEEE:**
  > [14] S. R. Gudi, "Enhancing Optical Character Recognition (OCR) Accuracy in Healthcare Prescription Processing using Artificial Neural Networks," *European Journal of Artificial Intelligence and Machine Learning*, vol. 4, no. 6, pp. 1–6, 2025, doi: 10.24018/ejai.2025.4.6.79.
- **Relevansi dengan MediSync:** Artikel ini mengkaji otomatisasi pembacaan citra resep dokter cetak maupun tulisan tangan menggunakan jaringan saraf tiruan dan *Optical Character Recognition* (OCR) untuk menekan kesalahan pembacaan obat (*medication error*) akibat pemrosesan manual. Landasan ini mendukung fitur ekstraksi cerdas foto resep dokter disertai verifikasi *Human-in-the-Loop* pada MediSync.

### [Ref-15] Evaluation of Prompt Engineering on the Performance of a Large Language Model in Document Information Extraction
- **Tahun Terbit:** 2025
- **Tautan DOI Terverifikasi:** https://doi.org/10.3390/electronics14112145
- **Target Resolusi Penerbit:** https://www.mdpi.com/2079-9292/14/11/2145
- **Sitasi APA 7th:**
  > Chen, L.-C., Weng, H.-T., Pardeshi, M. S., Chen, C.-M., Sheu, R.-K., & Pai, K.-C. (2025). Evaluation of prompt engineering on the performance of a large language model in document information extraction. *Electronics*, *14*(11), Article 2145. https://doi.org/10.3390/electronics14112145
- **Sitasi IEEE:**
  > [15] L.-C. Chen, H.-T. Weng, M. S. Pardeshi, C.-M. Chen, R.-K. Sheu, and K.-C. Pai, "Evaluation of Prompt Engineering on the Performance of a Large Language Model in Document Information Extraction," *Electronics*, vol. 14, no. 11, Art. no. 2145, 2025, doi: 10.3390/electronics14112145.
- **Relevansi dengan MediSync:** Penelitian ini mengevaluasi *pipeline* ekstraksi informasi kunci (*Key Information Extraction*) dari dokumen faktur dan struk kertas menggunakan *Large Language Model* (LLM) dengan teknik *prompt engineering* terstruktur. Metodologi tersebut mendasari arsitektur *AI Document Extraction* (*Image-to-Form Auto-Fill*) pada MediSync yang mengekstrak foto faktur pembelian PBF menjadi struktur JSON ketat untuk pengisian otomatis formulir penerimaan barang.

---

## Lampiran Siap Pakai: Daftar Pustaka Terurut

### A. Format APA 7th Edition (Urut Alfabetis)

Ardhana, V. Y. P. (2021). Perancangan sistem informasi Apotek Qamarul Huda menggunakan Unified Modeling Language (UML). *Jurnal Kesehatan Qamarul Huda*, *9*(2), 115–119. https://doi.org/10.37824/jkqh.v9i2.2021.309

Artarini, N. K., Estiyanti, N. M., & Paramitha, A. A. I. I. (2022). Analisis dan perancagan sistem informasi penjualan dan pengelolaan persediaan obat pada apotek. *Jutisi: Jurnal Ilmiah Teknik Informatika dan Sistem Informasi*, *11*(2), 423. https://doi.org/10.35889/jutisi.v11i2.931

Br Karo, Y. Y., & Lubis, F. R. (2025). Perancangan sistem informasi notifikasi kadaluwarsa obat pada Apotek Berkah Jaya dengan metode First Expired First Out (FEFO). *Jurnal Mahasiswa Sistem Informasi (JMSI)*, *7*(1), 49–59. https://doi.org/10.24127/jmsi.v7i1.10382

Chen, L.-C., Weng, H.-T., Pardeshi, M. S., Chen, C.-M., Sheu, R.-K., & Pai, K.-C. (2025). Evaluation of prompt engineering on the performance of a large language model in document information extraction. *Electronics*, *14*(11), Article 2145. https://doi.org/10.3390/electronics14112145

Evykasari, N. P., Darmanto, E., & Muzid, S. (2025). Sistem informasi manajemen persediaan obat di Apotek Jekulo menggunakan metode FEFO dan ROP. *JEKIN - Jurnal Teknik Informatika*, *5*(2), 936–949. https://doi.org/10.58794/jekin.v5i2.1618

Fadhilasari, A., Wahanani, H. E., & Akbar, F. A. (2024). Equivalence Partitioning dan Boundary Value Analysis dalam Black Box Testing pada platform e-commerce berbasis web di Lima Benua. *JATI (Jurnal Mahasiswa Teknik Informatika)*, *8*(3), 3362–3367. https://doi.org/10.36040/jati.v8i3.9673

Gudi, S. R. (2025). Enhancing Optical Character Recognition (OCR) accuracy in healthcare prescription processing using artificial neural networks. *European Journal of Artificial Intelligence and Machine Learning*, *4*(6), 1–6. https://doi.org/10.24018/ejai.2025.4.6.79

Khulaimi, M., & Syawaludin, M. (2023). Rancang bangun sistem informasi manajemen apotek berbasis web (Study kasus : Apotek Aya Farma). *Jurnal Surya Teknika*, *10*(2), 852–857. https://doi.org/10.37859/jst.v10i2.6337

Mary, T., & Febriyani, N. (2025). Peningkatan keamanan sistem informasi berbasis Laravel 12 dengan rate limiting dan Role-Based Access Control (RBAC). *Jurnal Teknologi dan Sistem Informasi Bisnis*, *7*(3), 473–481. https://doi.org/10.47233/jteksis.v7i3.1976

Perdana, G., Cahyo, A., & Awaludin, A. A. R. (2023). Sistem informasi pengolahan penjualan dan persediaan obat pada Apotek Fifa. *Jurnal Riset dan Aplikasi Mahasiswa Informatika (JRAMI)*, *4*(02), 203–210. https://doi.org/10.30998/jrami.v4i02.5395

Purnamasari, P., & Nursamsi, D. R. (2026). Sistem informasi manajemen stok obat berbasis web menggunakan algoritma FEFO pada Apotek Zema. *ZONAsi: Jurnal Sistem Informasi*, *8*(3), 1081–1095. https://doi.org/10.31849/kej85805

Putra, F. P. E., Efendi, R. W., Tamam, A. B., & Pramadi, W. A. (2025). Tren dan praktik terbaik dalam pengembangan web berbasis API: Kajian literatur terhadap framework Laravel dan React. *Infomatek*, *27*(1), 165–178. https://doi.org/10.23969/infomatek.v27i1.25122

Rahmadani, T., Haris, A., & Hendri. (2023). Perancangan sistem informasi penjualan pada Apotek Mitra Sehat berbasis web. *Jurnal Manajemen Teknologi dan Sistem Informasi (JMS)*, *3*(1), 303–312. https://doi.org/10.33998/jms.2023.3.1.787

Wodyk, R., & Skublewska-Paszkowska, M. (2020). Performance comparison of relational databases SQL Server, MySQL and PostgreSQL using a web application and the Laravel framework. *Journal of Computer Sciences Institute*, *17*, 358–364. https://doi.org/10.35784/jcsi.2279

Wulandari, A. S., Saepudin, A., Kinanti, M. P., Sudesi, Z., Saifudin, A., & Yulianti. (2022). Pengujian aplikasi sistem informasi akademik berbasis web menggunakan metode Black Box Testing Equivalence Partitioning. *Jurnal Teknologi Sistem Informasi dan Aplikasi*, *5*(2), 102. https://doi.org/10.32493/jtsi.v5i2.17561

### B. Format IEEE (Urut Nomor Sitasi)

[1] M. Khulaimi and M. Syawaludin, "Rancang Bangun Sistem Informasi Manajemen Apotek Berbasis Web (Study Kasus : Apotek Aya Farma)," *Jurnal Surya Teknika*, vol. 10, no. 2, pp. 852–857, 2023, doi: 10.37859/jst.v10i2.6337.

[2] T. Rahmadani, A. Haris, and Hendri, "Perancangan Sistem Informasi Penjualan Pada Apotek Mitra Sehat Berbasis Web," *Jurnal Manajemen Teknologi dan Sistem Informasi (JMS)*, vol. 3, no. 1, pp. 303–312, 2023, doi: 10.33998/jms.2023.3.1.787.

[3] G. Perdana, A. Cahyo, and A. A. R. Awaludin, "Sistem Informasi Pengolahan Penjualan dan Persediaan Obat pada Apotek Fifa," *Jurnal Riset dan Aplikasi Mahasiswa Informatika (JRAMI)*, vol. 4, no. 02, pp. 203–210, 2023, doi: 10.30998/jrami.v4i02.5395.

[4] N. K. Artarini, N. M. Estiyanti, and A. A. I. I. Paramitha, "Analisis Dan Perancagan Sistem Informasi Penjualan dan Pengelolaan Persediaan Obat Pada Apotek," *Jutisi: Jurnal Ilmiah Teknik Informatika dan Sistem Informasi*, vol. 11, no. 2, p. 423, 2022, doi: 10.35889/jutisi.v11i2.931.

[5] N. P. Evykasari, E. Darmanto, and S. Muzid, "Sistem Informasi Manajemen Persediaan Obat di Apotek Jekulo Menggunakan Metode FEFO dan ROP," *JEKIN - Jurnal Teknik Informatika*, vol. 5, no. 2, pp. 936–949, 2025, doi: 10.58794/jekin.v5i2.1618.

[6] Y. Y. Br Karo and F. R. Lubis, "Perancangan Sistem Informasi Notifikasi Kadaluwarsa Obat pada Apotek Berkah Jaya dengan Metode First Expired First Out (FEFO)," *Jurnal Mahasiswa Sistem Informasi (JMSI)*, vol. 7, no. 1, pp. 49–59, 2025, doi: 10.24127/jmsi.v7i1.10382.

[7] P. Purnamasari and D. R. Nursamsi, "Sistem Informasi Manajemen Stok Obat Berbasis Web Menggunakan Algoritma FEFO pada Apotek Zema," *ZONAsi: Jurnal Sistem Informasi*, vol. 8, no. 3, pp. 1081–1095, 2026, doi: 10.31849/kej85805.

[8] F. P. E. Putra, R. W. Efendi, A. B. Tamam, and W. A. Pramadi, "Tren dan Praktik Terbaik dalam Pengembangan Web Berbasis API : Kajian Literatur terhadap Framework Laravel dan React," *Infomatek*, vol. 27, no. 1, pp. 165–178, 2025, doi: 10.23969/infomatek.v27i1.25122.

[9] T. Mary and N. Febriyani, "Peningkatan Keamanan Sistem Informasi Berbasis Laravel 12 dengan Rate Limiting dan Role-Based Access Control (RBAC)," *Jurnal Teknologi dan Sistem Informasi Bisnis*, vol. 7, no. 3, pp. 473–481, 2025, doi: 10.47233/jteksis.v7i3.1976.

[10] R. Wodyk and M. Skublewska-Paszkowska, "Performance comparison of relational databases SQL Server, MySQL and PostgreSQL using a web application and the Laravel framework," *Journal of Computer Sciences Institute*, vol. 17, pp. 358–364, 2020, doi: 10.35784/jcsi.2279.

[11] V. Y. P. Ardhana, "Perancangan Sistem Informasi Apotek Qamarul Huda Menggunakan Unified Modeling Language (UML)," *Jurnal Kesehatan Qamarul Huda*, vol. 9, no. 2, pp. 115–119, 2021, doi: 10.37824/jkqh.v9i2.2021.309.

[12] A. S. Wulandari, A. Saepudin, M. P. Kinanti, Z. Sudesi, A. Saifudin, and Yulianti, "Pengujian Aplikasi Sistem Informasi Akademik Berbasis Web Menggunakan Metode Black Box Testing Equivalence Partitioning," *Jurnal Teknologi Sistem Informasi dan Aplikasi*, vol. 5, no. 2, p. 102, 2022, doi: 10.32493/jtsi.v5i2.17561.

[13] A. Fadhilasari, H. E. Wahanani, and F. A. Akbar, "Equivalence Partitioning dan Boundary Value Analysis dalam Black Box Testing pada Platform E-Commerce Berbasis Web di Lima Benua," *JATI (Jurnal Mahasiswa Teknik Informatika)*, vol. 8, no. 3, pp. 3362–3367, 2024, doi: 10.36040/jati.v8i3.9673.

[14] S. R. Gudi, "Enhancing Optical Character Recognition (OCR) Accuracy in Healthcare Prescription Processing using Artificial Neural Networks," *European Journal of Artificial Intelligence and Machine Learning*, vol. 4, no. 6, pp. 1–6, 2025, doi: 10.24018/ejai.2025.4.6.79.

[15] L.-C. Chen, H.-T. Weng, M. S. Pardeshi, C.-M. Chen, R.-K. Sheu, and K.-C. Pai, "Evaluation of Prompt Engineering on the Performance of a Large Language Model in Document Information Extraction," *Electronics*, vol. 14, no. 11, Art. no. 2145, 2025, doi: 10.3390/electronics14112145.
