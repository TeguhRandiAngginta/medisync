import copy
import re
import shutil
from pathlib import Path
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SRC_CANDIDATE_2 = Path('docs/Laporan_Magang_TeguhRandiAngginta_FINAL_2.docx')
SRC_CANDIDATE_1 = Path('docs/Laporan_Magang_TeguhRandiAngginta_FINAL.docx')
DST_DOCX = Path('docs/Laporan_Magang_TeguhRandiAngginta_FINAL_3.docx')
SCREENSHOT_DIR = Path('docs/screenshots')

WP_NS = '{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}'
A_NS = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
R_NS = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'


def parse_italic_markup(text):
    parts = re.split(r'(\*[^*]+\*)', text)
    out = []
    for part in parts:
        if not part:
            continue
        if part.startswith('*') and part.endswith('*') and len(part) > 2:
            out.append((part[1:-1], True))
        else:
            out.append((part, False))
    return out


def set_paragraph_markup(p, text_with_italics):
    for child in list(p._p):
        if child.tag != qn('w:pPr'):
            p._p.remove(child)
    for seg_text, is_italic in parse_italic_markup(text_with_italics):
        r = p.add_run(seg_text)
        if is_italic:
            r.italic = True


def insert_paragraph_after(ref_p, text_with_italics, template_pPr=None):
    new_p_el = OxmlElement('w:p')
    if template_pPr is not None:
        new_p_el.append(copy.deepcopy(template_pPr))
    ref_p._p.addnext(new_p_el)
    from docx.text.paragraph import Paragraph
    new_p = Paragraph(new_p_el, ref_p._parent)
    for seg_text, is_italic in parse_italic_markup(text_with_italics):
        r = new_p.add_run(seg_text)
        if is_italic:
            r.italic = True
    return new_p


def remove_paragraph(p):
    parent = p._p.getparent()
    if parent is not None:
        parent.remove(p._p)


def find_paragraph(doc, predicate, label):
    for p in doc.paragraphs:
        if predicate(p):
            return p
    raise RuntimeError(f'Paragraph not found: {label}')


def replace_image_before_caption(doc, caption_substr: str, img_path: Path):
    if not img_path.exists():
        raise FileNotFoundError(f'Screenshot missing: {img_path}')
    paras = doc.paragraphs
    found_idx = None
    for idx, p in enumerate(paras):
        if p.style.name == 'Caption' and caption_substr in p.text:
            found_idx = idx
            break
    if found_idx is None or found_idx == 0:
        raise RuntimeError(f'Caption not found: {caption_substr}')

    img_p = paras[found_idx - 1]
    blip = img_p._p.find(f'.//{A_NS}blip')
    if blip is None:
        raise RuntimeError(f'Image blip not found before caption: {caption_substr}')
    rid = blip.attrib.get(f'{R_NS}embed')
    doc.part.rels[rid].target_part._blob = img_path.read_bytes()

    for ext in img_p._p.findall(f'.//{WP_NS}extent'):
        cx = int(ext.attrib['cx'])
        ext.attrib['cy'] = str(round(cx * 900 / 1440))
    for a_ext in img_p._p.findall(f'.//{A_NS}xfrm/{A_NS}ext'):
        cx = int(a_ext.attrib['cx'])
        a_ext.attrib['cy'] = str(round(cx * 900 / 1440))


def make_hanging_pPr(left=540, hanging=540, line=276, after=120):
    pPr = OxmlElement('w:pPr')
    jc = OxmlElement('w:jc')
    jc.set(qn('w:val'), 'both')
    pPr.append(jc)
    spacing = OxmlElement('w:spacing')
    spacing.set(qn('w:after'), str(after))
    spacing.set(qn('w:line'), str(line))
    spacing.set(qn('w:lineRule'), 'auto')
    pPr.append(spacing)
    ind = OxmlElement('w:ind')
    ind.set(qn('w:left'), str(left))
    ind.set(qn('w:hanging'), str(hanging))
    pPr.append(ind)
    return pPr


def main():
    src = SRC_CANDIDATE_2 if SRC_CANDIDATE_2.exists() else SRC_CANDIDATE_1
    if not src.exists():
        raise FileNotFoundError('Neither FINAL_2.docx nor FINAL.docx found in docs/')
    print(f'[source] Copying from {src} -> {DST_DOCX}')
    shutil.copy2(src, DST_DOCX)
    doc = Document(DST_DOCX)

    # =========================================================================
    # (3a) Replace Gambar 4.4, Gambar 4.9, and Gambar 4.12 with new populated screenshots
    # =========================================================================
    updates = [
        ('Antarmuka Dashboard Utama dan Ringkasan Peringatan Dini Apotek', '03_dashboard.png'),
        ('Antarmuka Layanan Pencatatan dan Penebusan Resep Dokter', '15_resep_masuk.png'),
        ('Antarmuka Laporan Penjualan, HPP, dan Audit Trail Aktivitas Sistem', '17_laporan_pembukuan.png'),
    ]
    for cap_sub, fname in updates:
        replace_image_before_caption(doc, cap_sub, SCREENSHOT_DIR / fname)
        print(f'[3a] Replaced screenshot for "{cap_sub}" <- {fname}')

    # =========================================================================
    # (3b) Apply STRICT SINGLE-OCCURRENCE citations [1]..[16] in exact sequence
    # =========================================================================

    # --- Bab 1.1: [1] Kemenkes 2016 (P1), [2] Rahmadani 2023 (P2), [3] Evykasari 2025 (P3) ---
    p_11_1 = find_paragraph(
        doc,
        lambda p: p.text.startswith('Perkembangan teknologi informasi mendorong transformasi digital'),
        'Bab 1.1 Paragraf 1'
    )
    p_11_2 = find_paragraph(
        doc,
        lambda p: p.text.startswith('Pada praktik operasional apotek yang masih mengandalkan pencatatan manual'),
        'Bab 1.1 Paragraf 2'
    )
    p_11_3 = find_paragraph(
        doc,
        lambda p: p.text.startswith('Selama melaksanakan program Magang Industri di CV. Tri Nusa Teknologi'),
        'Bab 1.1 Paragraf 3'
    )

    set_paragraph_markup(
        p_11_1,
        'Perkembangan teknologi informasi mendorong transformasi digital di berbagai sektor usaha, termasuk pada '
        'bidang layanan kesehatan dan pengelolaan sediaan farmasi. Apotek sebagai sarana pelayanan kefarmasian '
        'dituntut untuk menyelenggarakan pengelolaan ratusan hingga ribuan jenis obat, pelayanan resep, serta '
        'pencatatan mutasi secara akurat, cepat, dan patuh terhadap standar pelayanan kefarmasian sesuai Peraturan '
        'Menteri Kesehatan Republik Indonesia Nomor 73 Tahun 2016 maupun regulasi Badan Pengawas Obat dan Makanan '
        '(BPOM) [1]. Pengelolaan inventaris farmasi memiliki karakteristik khusus dibandingkan perdagangan ritel '
        'biasa karena setiap item obat terikat pada nomor *batch* produksi pabrik dan tanggal kedaluwarsa (*expired '
        'date*) yang menentukan kelayakan konsumsi serta urutan distribusi barang.'
    )
    set_paragraph_markup(
        p_11_2,
        'Pada praktik operasional apotek yang masih mengandalkan pencatatan manual maupun sistem kasir konvensional '
        'tanpa pelacakan *batch*, petugas sering mengalami kesulitan dalam memantau sediaan obat yang mendekati masa '
        'kedaluwarsa. Kondisi tersebut berisiko menimbulkan penumpukan stok lama di gudang hingga melewati batas '
        'layak pakai yang berujung pada kerugian finansial, sekaligus memicu ketidaksesuaian antara catatan kartu '
        'stok pembukuan dengan jumlah fisik obat di rak serta keterlambatan penyusunan laporan transaksi [2]. Selain '
        'itu, proses penginputan puluhan baris faktur pembelian dari Pedagang Besar Farmasi (PBF) dan pembacaan resep '
        'dokter secara manual membutuhkan waktu yang relatif lama serta rentan terhadap kesalahan pencatatan manusia '
        '(*human error*).'
    )
    set_paragraph_markup(
        p_11_3,
        'Selama melaksanakan program Magang Industri di CV. Tri Nusa Teknologi yang berlokasi di Kota Langsa, '
        'Provinsi Aceh, Penulis terlibat langsung dalam analisis kebutuhan dan rekayasa perangkat lunak berbasis '
        '*web* yang berfokus pada digitalisasi operasional bisnis dan fasilitas kesehatan. Berdasarkan hasil '
        'observasi kebutuhan sistem manajemen farmasi di mitra industri, dirancang dan dibangun sebuah aplikasi '
        'bernama MediSync yang mengintegrasikan pengelolaan master obat, pencatatan faktur pembelian PBF berbasis '
        '*batch*, transaksi kasir *Point of Sale* (POS), pelayanan resep dokter, *stock opname*, serta pengendalian '
        'persediaan menggunakan metode *First Expired First Out* (FEFO) dan pemantauan batas stok minimum secara '
        'otomatis pada setiap pengeluaran stok [3].'
    )
    print('[3b] Bab 1.1 updated with unique citations [1], [2], [3].')

    # --- Bab 3.5: 5 paragraphs citing [4]-[13] uniquely (delete duplicate UML/Black-Box paragraph) ---
    h_lt = find_paragraph(
        doc,
        lambda p: p.style.name == 'Heading 2' and p.text.strip() == 'Landasan Teori',
        'Heading 2 Landasan Teori'
    )
    paras = doc.paragraphs
    lt_idx = next(i for i, p in enumerate(paras) if p._p is h_lt._p)
    old_lt_paras = []
    for p in paras[lt_idx + 1:]:
        if p.style.name.startswith('Heading'):
            break
        old_lt_paras.append(p)

    if not old_lt_paras:
        raise RuntimeError('No paragraphs found under Landasan Teori')

    teori_pPr = copy.deepcopy(old_lt_paras[0]._p.find(qn('w:pPr')))
    for extra_p in old_lt_paras[1:]:
        remove_paragraph(extra_p)

    lt_5_paragraphs = [
        # Paragraf 1: [4] Khulaimi 2023, [5] Perdana 2023, [6] Artarini 2022
        (
            'Pengembangan sistem informasi manajemen apotek berbasis *web* bertujuan mengintegrasikan alur '
            'pengelolaan katalog obat, pengadaan barang dari distributor, transaksi penjualan kepada konsumen, '
            'hingga rekapitulasi pelaporan secara terpusat bagi apoteker pengelola [4]. Pengolahan data penjualan '
            'harian yang terhubung langsung dengan mutasi persediaan serta pembatasan hak akses operator terbukti '
            'mempermudah pengawasan operasional apotek dibandingkan pembukuan konvensional [5]. Agar sistem berjalan '
            'efektif dan selaras dengan proses bisnis kefarmasian, perancangan sistem informasi penjualan dan '
            'persediaan obat perlu didasarkan pada elisitasi kebutuhan pengguna serta pemodelan alur kerja pengadaan '
            'hingga pelaporan manajerial secara terstruktur [6].'
        ),
        # Paragraf 2: [7] Br Karo 2025, [8] Purnamasari 2026
        (
            'Pada aspek pengendalian mutu sediaan farmasi, metode *First Expired First Out* (FEFO) memprioritaskan '
            'pengeluaran *batch* obat berdasarkan tanggal kedaluwarsa terdekat disertai sistem notifikasi peringatan '
            'dini guna mencegah obat melewati masa layak konsumsi dan menjamin keselamatan pasien [7]. Implementasi '
            'algoritma FEFO pada sistem manajemen stok berbasis *web* bekerja dengan mengurutkan tanggal kedaluwarsa '
            '*batch* aktif secara *ascending* sehingga alokasi pemotongan stok lintas-*batch* berlangsung otomatis '
            'dan transparan menggantikan pencatatan *spreadsheet* manual [8].'
        ),
        # Paragraf 3: [9] Putra 2025, [10] Mary 2025
        (
            'Dari sisi arsitektur perangkat lunak *web* modern, integrasi *framework* Laravel pada sisi *backend* '
            'dan *library* React pada sisi *frontend* menghasilkan struktur kode yang modular, reaktif, serta mudah '
            'dipelihara untuk aplikasi bisnis berskala produksi [9]. Pada MediSync, arsitektur Laravel 12 diperluas '
            'dengan *Service Layer* dan *Repository Pattern* serta dijembatani Inertia.js agar antarmuka berjalan '
            'responsif layaknya *Single-Page Application* (SPA). Untuk melindungi *endpoint* sistem informasi dari '
            'akses tidak sah maupun serangan permintaan berlebih, penerapan *Role-Based Access Control* (RBAC) yang '
            'dikombinasikan dengan mekanisme *rate limiting* pada Laravel 12 terbukti efektif meningkatkan keamanan '
            'aplikasi [10].'
        ),
        # Paragraf 4: [11] Wodyk 2020
        (
            'Pemilihan sistem manajemen basis data relasional (*Relational Database Management System*) sangat '
            'menentukan konsistensi transaksi dan kecepatan eksekusi kueri pada sistem persediaan apotek. Studi '
            'komparatif kinerja basis data relasional pada aplikasi *web* berbasis Laravel membuktikan bahwa '
            'PostgreSQL memiliki keandalan tinggi dalam menangani integritas relasional, transaksi kompleks, serta '
            'operasi penggabungan tabel (*join*) [11]. Dukungan penguncian baris (*row-level locking* melalui '
            '*SELECT FOR UPDATE*) dan indeks unik parsial pada PostgreSQL dimanfaatkan secara langsung di MediSync '
            'untuk mencegah kondisi balap (*race condition*) saat pemotongan stok FEFO dan pembukaan sesi *shift* '
            'kasir secara bersamaan.'
        ),
        # Paragraf 5: [12] Gudi 2025, [13] Chen 2025
        (
            'Sebagai penguatan inovasi otomasi layanan kefarmasian, pemanfaatan kecerdasan buatan (*Artificial '
            'Intelligence*) melalui *Optical Character Recognition* (OCR) berbasis jaringan saraf tiruan terbukti '
            'mampu mengotomatisasi pembacaan citra resep medis cetak maupun tulisan tangan serta menekan risiko '
            'kesalahan pengobatan (*medication error*) akibat pemrosesan manual [12]. Selain itu, pendekatan '
            'ekstraksi informasi kunci (*Key Information Extraction*) berbasis *Large Language Model* (LLM) dengan '
            'teknik *prompt engineering* terstruktur memungkinkan konversi dokumen faktur dan struk pembelian '
            'menjadi struktur data siap olah secara presisi [13]. Kedua pendekatan tersebut melandasi arsitektur '
            'ekstraksi dokumen *Vision-LLM* lokal berbasis Ollama pada MediSync yang dilengkapi verifikasi '
            '*Human-in-the-Loop* oleh petugas apotek.'
        ),
    ]

    set_paragraph_markup(old_lt_paras[0], lt_5_paragraphs[0])
    anchor = old_lt_paras[0]
    for p_txt in lt_5_paragraphs[1:]:
        anchor = insert_paragraph_after(anchor, p_txt, template_pPr=teori_pPr)
    print('[3b] Bab 3.5 updated to 5 paragraphs (UML/Black-Box duplicate removed) with unique citations [4]-[13].')

    # --- Bab 4.1.1: [14] Ardhana 2021 ---
    p_411 = find_paragraph(
        doc,
        lambda p: 'Pemodelan interaksi fungsional antara pengguna dengan sistem' in p.text,
        'Bab 4.1.1 Paragraf 1 (Use Case Diagram)'
    )
    set_paragraph_markup(
        p_411,
        'Pemodelan interaksi fungsional antara pengguna dengan sistem MediSync dirancang menggunakan *Unified '
        'Modeling Language* (UML) berupa *Use Case Diagram* untuk memetakan batas sistem (*system boundary*) serta '
        'pembagian hak akses berbasis peran atau *Role-Based Access Control* (RBAC) pada operasional apotek [14]. '
        'Berdasarkan konfigurasi *middleware* otorisasi pada rute aplikasi dan pengendali akses di tingkat '
        '*controller*, sistem MediSync melibatkan tiga aktor utama yang tersusun dalam hierarki pewarisan wewenang '
        '(*generalization*), yaitu Kasir pada tingkat operasional transaksi, Apoteker pada tingkat pengelolaan '
        'kefarmasian dan inventaris, serta Pemilik (Superadmin) pada tingkat eksekutif yang mewarisi seluruh '
        'kemampuan Apoteker maupun Kasir.'
    )
    print('[3b] Bab 4.1.1 updated with unique citation [14].')

    # --- Bab 4.3.2: [15] Wulandari 2022 & [16] Fadhilasari 2024 ---
    p_432 = find_paragraph(
        doc,
        lambda p: 'Untuk memastikan seluruh fitur utama berjalan sesuai dengan spesifikasi kebutuhan' in p.text,
        'Bab 4.3.2 Paragraf 1 (Black-Box Testing)'
    )
    set_paragraph_markup(
        p_432,
        'Untuk memastikan seluruh fitur utama berjalan sesuai dengan spesifikasi kebutuhan tanpa galat logika, '
        'dilakukan pengujian fungsional menggunakan metode *Black-Box Testing* melalui teknik *Equivalence '
        'Partitioning* guna memvalidasi partisi masukan valid maupun tidak valid pada setiap formulir aplikasi [15] '
        'serta *Boundary Value Analysis* untuk menguji batas nilai kuantitas stok, ambang hari karantina FEFO, dan '
        'nominal transaksi [16], yang didukung pula oleh 152 pengujian otomatis menggunakan PHPUnit (*Feature* dan '
        '*Unit Test*) dengan data simulasi apotek sebanyak lima belas jenis obat, tiga pemasok, lima lokasi rak, dan '
        'dua puluh lima *product batch*. Pengujian mencakup validasi hak akses peran pengguna, pencatatan faktur '
        'pembelian PBF, pengurutan prioritas FEFO lintas-*batch*, karantina 30 hari sebelum kedaluwarsa, Retur PBF, '
        'ekstraksi dokumen AI lokal berbasis Ollama, cetak *Copy Resep* PDF dan etiket, audit keamanan, serta '
        'rekonsiliasi *shift* kasir. Ringkasan skenario dan hasil pengujian disajikan pada Tabel 4.21.'
    )
    print('[3b] Bab 4.3.2 updated with unique citations [15] and [16].')

    # =========================================================================
    # (3c) Reorder Daftar Pustaka [1]..[16] matching exact order of appearance
    # =========================================================================
    p_dp = find_paragraph(
        doc,
        lambda p: p.text.strip() == 'DAFTAR PUSTAKA',
        'DAFTAR PUSTAKA'
    )
    all_paras = doc.paragraphs
    dp_idx = next(i for i, p in enumerate(all_paras) if p._p is p_dp._p)
    old_dp_items = []
    for cand in all_paras[dp_idx + 1:]:
        if cand.style.name == 'Heading 1' and 'Lampiran' in cand.text:
            break
        if cand.text.strip().startswith('[') or (not cand.text.strip() and 'w:br' not in cand._p.xml and 'sectPr' not in cand._p.xml):
            old_dp_items.append(cand)
    for item in old_dp_items:
        remove_paragraph(item)

    dp_pPr = make_hanging_pPr(left=540, hanging=540, line=276, after=120)
    ordered_ieee_refs = [
        '[1]\tKementerian Kesehatan Republik Indonesia, *Peraturan Menteri Kesehatan Republik Indonesia Nomor 73 Tahun 2016 tentang Standar Pelayanan Kefarmasian di Apotek*. Jakarta: Berita Negara Republik Indonesia Tahun 2017 Nomor 50, 2016.',
        '[2]\tT. Rahmadani, A. Haris, and Hendri, "Perancangan Sistem Informasi Penjualan Pada Apotek Mitra Sehat Berbasis Web," *Jurnal Manajemen Teknologi dan Sistem Informasi (JMS)*, vol. 3, no. 1, pp. 303–312, 2023, doi: 10.33998/jms.2023.3.1.787.',
        '[3]\tN. P. Evykasari, E. Darmanto, and S. Muzid, "Sistem Informasi Manajemen Persediaan Obat di Apotek Jekulo Menggunakan Metode FEFO dan ROP," *JEKIN - Jurnal Teknik Informatika*, vol. 5, no. 2, pp. 936–949, 2025, doi: 10.58794/jekin.v5i2.1618.',
        '[4]\tM. Khulaimi and M. Syawaludin, "Rancang Bangun Sistem Informasi Manajemen Apotek Berbasis Web (Study Kasus : Apotek Aya Farma)," *Jurnal Surya Teknika*, vol. 10, no. 2, pp. 852–857, 2023, doi: 10.37859/jst.v10i2.6337.',
        '[5]\tG. Perdana, A. Cahyo, and A. A. R. Awaludin, "Sistem Informasi Pengolahan Penjualan dan Persediaan Obat pada Apotek Fifa," *Jurnal Riset dan Aplikasi Mahasiswa Informatika (JRAMI)*, vol. 4, no. 02, pp. 203–210, 2023, doi: 10.30998/jrami.v4i02.5395.',
        '[6]\tN. K. Artarini, N. M. Estiyanti, and A. A. I. I. Paramitha, "Analisis Dan Perancagan Sistem Informasi Penjualan dan Pengelolaan Persediaan Obat Pada Apotek," *Jutisi: Jurnal Ilmiah Teknik Informatika dan Sistem Informasi*, vol. 11, no. 2, p. 423, 2022, doi: 10.35889/jutisi.v11i2.931.',
        '[7]\tY. Y. Br Karo and F. R. Lubis, "Perancangan Sistem Informasi Notifikasi Kadaluwarsa Obat pada Apotek Berkah Jaya dengan Metode First Expired First Out (FEFO)," *Jurnal Mahasiswa Sistem Informasi (JMSI)*, vol. 7, no. 1, pp. 49–59, 2025, doi: 10.24127/jmsi.v7i1.10382.',
        '[8]\tP. Purnamasari and D. R. Nursamsi, "Sistem Informasi Manajemen Stok Obat Berbasis Web Menggunakan Algoritma FEFO pada Apotek Zema," *ZONAsi: Jurnal Sistem Informasi*, vol. 8, no. 3, pp. 1081–1095, 2026, doi: 10.31849/kej85805.',
        '[9]\tF. P. E. Putra, R. W. Efendi, A. B. Tamam, and W. A. Pramadi, "Tren dan Praktik Terbaik dalam Pengembangan Web Berbasis API : Kajian Literatur terhadap Framework Laravel dan React," *Infomatek*, vol. 27, no. 1, pp. 165–178, 2025, doi: 10.23969/infomatek.v27i1.25122.',
        '[10]\tT. Mary and N. Febriyani, "Peningkatan Keamanan Sistem Informasi Berbasis Laravel 12 dengan Rate Limiting dan Role-Based Access Control (RBAC)," *Jurnal Teknologi dan Sistem Informasi Bisnis*, vol. 7, no. 3, pp. 473–481, 2025, doi: 10.47233/jteksis.v7i3.1976.',
        '[11]\tR. Wodyk and M. Skublewska-Paszkowska, "Performance comparison of relational databases SQL Server, MySQL and PostgreSQL using a web application and the Laravel framework," *Journal of Computer Sciences Institute*, vol. 17, pp. 358–364, 2020, doi: 10.35784/jcsi.2279.',
        '[12]\tS. R. Gudi, "Enhancing Optical Character Recognition (OCR) Accuracy in Healthcare Prescription Processing using Artificial Neural Networks," *European Journal of Artificial Intelligence and Machine Learning*, vol. 4, no. 6, pp. 1–6, 2025, doi: 10.24018/ejai.2025.4.6.79.',
        '[13]\tL.-C. Chen, H.-T. Weng, M. S. Pardeshi, C.-M. Chen, R.-K. Sheu, and K.-C. Pai, "Evaluation of Prompt Engineering on the Performance of a Large Language Model in Document Information Extraction," *Electronics*, vol. 14, no. 11, Art. no. 2145, 2025, doi: 10.3390/electronics14112145.',
        '[14]\tV. Y. P. Ardhana, "Perancangan Sistem Informasi Apotek Qamarul Huda Menggunakan Unified Modeling Language (UML)," *Jurnal Kesehatan Qamarul Huda*, vol. 9, no. 2, pp. 115–119, 2021, doi: 10.37824/jkqh.v9i2.2021.309.',
        '[15]\tA. S. Wulandari, A. Saepudin, M. P. Kinanti, Z. Sudesi, A. Saifudin, and Yulianti, "Pengujian Aplikasi Sistem Informasi Akademik Berbasis Web Menggunakan Metode Black Box Testing Equivalence Partitioning," *Jurnal Teknologi Sistem Informasi dan Aplikasi*, vol. 5, no. 2, p. 102, 2022, doi: 10.32493/jtsi.v5i2.17561.',
        '[16]\tA. Fadhilasari, H. E. Wahanani, and F. A. Akbar, "Equivalence Partitioning dan Boundary Value Analysis dalam Black Box Testing pada Platform E-Commerce Berbasis Web di Lima Benua," *JATI (Jurnal Mahasiswa Teknik Informatika)*, vol. 8, no. 3, pp. 3362–3367, 2024, doi: 10.36040/jati.v8i3.9673.',
    ]

    anchor = p_dp
    for ref_txt in ordered_ieee_refs:
        anchor = insert_paragraph_after(anchor, ref_txt, template_pPr=dp_pPr)
    # Add 1 clean spacer paragraph before page break / Lampiran
    insert_paragraph_after(anchor, '')
    print('[3c] Daftar Pustaka reordered [1]-[16] matching exact order of appearance.')

    doc.save(DST_DOCX)
    print(f'[saved] {DST_DOCX} ({DST_DOCX.stat().st_size // 1024} KB)')


if __name__ == '__main__':
    main()
