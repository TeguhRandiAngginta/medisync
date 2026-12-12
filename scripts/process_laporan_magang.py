import copy
import os
import re
import shutil
from pathlib import Path
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SRC_DOCX = Path('docs/Laporan_Magang_TeguhRandiAngginta.docx')
DST_DOCX = Path('docs/Laporan_Magang_TeguhRandiAngginta_FINAL.docx')
SCREENSHOT_DIR = Path('docs/screenshots')
RIS_PATH = Path('docs/referensi_medisync.ris')

WP_NS = '{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}'
A_NS = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
R_NS = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'


def add_rich_runs(p, segments):
    """Add runs to paragraph p from list of (text, italic) tuples."""
    for text, is_italic in segments:
        r = p.add_run(text)
        if is_italic:
            r.italic = True


def parse_italic_markup(text):
    """Convert *italic* segments into list of (text, bool) tuples."""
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
    """Replace paragraph runs while keeping pPr intact."""
    for child in list(p._p):
        if child.tag != qn('w:pPr'):
            p._p.remove(child)
    add_rich_runs(p, parse_italic_markup(text_with_italics))


def insert_paragraph_after(ref_p, text_with_italics, template_pPr=None):
    """Insert a new <w:p> right after ref_p, cloning template_pPr if provided."""
    new_p_el = OxmlElement('w:p')
    if template_pPr is not None:
        new_p_el.append(copy.deepcopy(template_pPr))
    ref_p._p.addnext(new_p_el)
    from docx.text.paragraph import Paragraph
    new_p = Paragraph(new_p_el, ref_p._parent)
    add_rich_runs(new_p, parse_italic_markup(text_with_italics))
    return new_p


def insert_paragraph_before(ref_p, text_with_italics, template_pPr=None):
    """Insert a new <w:p> right before ref_p, cloning template_pPr if provided."""
    new_p_el = OxmlElement('w:p')
    if template_pPr is not None:
        new_p_el.append(copy.deepcopy(template_pPr))
    ref_p._p.addprevious(new_p_el)
    from docx.text.paragraph import Paragraph
    new_p = Paragraph(new_p_el, ref_p._parent)
    add_rich_runs(new_p, parse_italic_markup(text_with_italics))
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


def strip_backticks_in_element(el):
    count = 0
    for t in el.iter(qn('w:t')):
        if t.text and '`' in t.text:
            count += t.text.count('`')
            t.text = t.text.replace('`', '')
    return count


def replace_image_in_paragraph(doc, p, img_path: Path):
    """Replace embedded image blob and adjust cy for 1440x900 (16:10) aspect ratio."""
    blip = p._p.find(f'.//{A_NS}blip')
    if blip is None:
        raise RuntimeError(f'No blip found in image paragraph')
    rid = blip.attrib.get(f'{R_NS}embed')
    if rid not in doc.part.rels:
        raise RuntimeError(f'Relationship {rid} not found')

    img_bytes = img_path.read_bytes()
    doc.part.rels[rid].target_part._blob = img_bytes

    # Update extent (1440x900 => aspect ratio 1.6) preserving existing width cx
    for ext in p._p.findall(f'.//{WP_NS}extent'):
        cx = int(ext.attrib['cx'])
        cy = round(cx * 900 / 1440)
        ext.attrib['cy'] = str(cy)
    for a_ext in p._p.findall(f'.//{A_NS}xfrm/{A_NS}ext'):
        cx = int(a_ext.attrib['cx'])
        cy = round(cx * 900 / 1440)
        a_ext.attrib['cy'] = str(cy)


def append_table_row_styled(table, values):
    """Append a row cloning exact XML styling (tcPr, trPr, pPr, rPr) from the last row."""
    last_tr = table.rows[-1]._tr
    new_tr = copy.deepcopy(last_tr)
    table._tbl.append(new_tr)
    new_row = table.rows[-1]
    for idx, val in enumerate(values):
        cell = new_row.cells[idx]
        p = cell.paragraphs[0]
        # Preserve pPr and first run rPr
        rPr_template = None
        for r in p._p.findall(qn('w:r')):
            rPr = r.find(qn('w:rPr'))
            if rPr is not None:
                rPr_template = copy.deepcopy(rPr)
                break
        for child in list(p._p):
            if child.tag != qn('w:pPr'):
                p._p.remove(child)
        for seg_text, is_italic in parse_italic_markup(val):
            r = p.add_run(seg_text)
            if rPr_template is not None:
                r._r.insert(0, copy.deepcopy(rPr_template))
            if is_italic:
                r.italic = True


def make_hanging_pPr(left=720, hanging=360, line=360, after=120):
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
    if not SRC_DOCX.exists():
        raise FileNotFoundError(f'Original DOCX not found: {SRC_DOCX}')

    shutil.copy2(SRC_DOCX, DST_DOCX)
    doc = Document(DST_DOCX)

    # =========================================================================
    # (1) Sub-bab 2.2: Lengkapi 6 misi utama CV. Tri Nusa Teknologi
    # =========================================================================
    p_misi1 = find_paragraph(
        doc,
        lambda p: 'Mengembangkan perangkat lunak yang berkualitas, aman, dan mudah digunakan' in p.text,
        'Sub-bab 2.2 Misi 1'
    )
    misi_pPr = make_hanging_pPr(left=720, hanging=360, line=360, after=120)
    # Replace pPr of misi1 cleanly for consistent numbered list alignment
    old_pPr = p_misi1._p.find(qn('w:pPr'))
    if old_pPr is not None:
        p_misi1._p.remove(old_pPr)
    p_misi1._p.insert(0, copy.deepcopy(misi_pPr))
    set_paragraph_markup(
        p_misi1,
        '1.\tMengembangkan perangkat lunak yang berkualitas, aman, dan mudah digunakan sesuai dengan kebutuhan nyata pengguna di lapangan.'
    )

    misi_tambahan = [
        '2.\tMendorong percepatan transformasi digital bagi fasilitas pelayanan kesehatan, pelaku usaha kecil dan menengah, serta instansi pemerintahan di Kota Langsa dan Provinsi Aceh melalui produk unggulan mandiri seperti Clinive dan Pajoh.',
        '3.\tMenyediakan layanan pengembangan perangkat lunak khusus (*custom software*) serta pengelolaan infrastruktur *server* yang andal, efisien, dan berkelanjutan sesuai kebutuhan operasional mitra.',
        '4.\tMenerapkan standar rekayasa perangkat lunak modern, keamanan data, dan penjaminan mutu (*quality assurance*) secara konsisten pada setiap tahapan siklus hidup pengembangan aplikasi.',
        '5.\tMemberikan layanan dukungan teknis, pemeliharaan sistem, dan pendampingan pengguna yang responsif untuk menjamin keberlangsungan operasional bisnis klien.',
        '6.\tMembangun ekosistem talenta teknologi informasi daerah melalui budaya kerja tim yang kolaboratif, pembelajaran teknologi berkelanjutan, serta pembinaan calon pengembang muda melalui program magang industri.',
    ]
    anchor = p_misi1
    for m_txt in misi_tambahan:
        anchor = insert_paragraph_after(anchor, m_txt, template_pPr=misi_pPr)
    print('[1] Sub-bab 2.2: 6 misi utama CV. Tri Nusa Teknologi dilengkapi.')

    # =========================================================================
    # (2) Sub-bab 2.4: Lengkapi kalimat terakhir yang terpotong
    # =========================================================================
    p_struktur = find_paragraph(
        doc,
        lambda p: 'mengelola dokumen legalitas, korespondensi, dan pencatatan' in p.text,
        'Sub-bab 2.4 Struktur Organisasi'
    )
    fixed_struktur = p_struktur.text.rstrip()
    if fixed_struktur.endswith('pencatatan'):
        fixed_struktur += ' keuangan serta administrasi operasional perusahaan.'
    set_paragraph_markup(
        p_struktur,
        fixed_struktur
        .replace('Backend Developer', '*Backend Developer*')
        .replace('Frontend Developer', '*Frontend Developer*')
        .replace('Quality Assurance', '*Quality Assurance*')
        .replace('Support', '*Support*')
    )
    print('[2] Sub-bab 2.4: Kalimat terpotong berhasil dilengkapi.')

    # =========================================================================
    # (3) Sub-bab 3.2.5: Sinkronkan Aktivitas Bulan Ke-5 dengan MediSync aktual
    # =========================================================================
    p_bulan5 = find_paragraph(
        doc,
        lambda p: 'Pada bulan kelima hingga akhir masa magang' in p.text,
        'Sub-bab 3.2.5 Aktivitas Bulan Ke-5'
    )
    bulan5_text = (
        'Pada bulan kelima hingga akhir masa magang (1 Desember 2026 sampai dengan 4 Januari 2027), Penulis '
        'menyempurnakan seluruh fitur transaksional, pengendalian persediaan, integrasi kecerdasan buatan lokal, '
        'serta audit kualitas pada MediSync. Pada minggu pertama, Penulis memfinalisasi skema pembayaran lokal '
        'untuk metode Tunai, QRIS, dan Transfer beserta pembayaran terpisah (*Split Payment*), menerapkan aturan '
        'karantina otomatis *First Expired First Out* (FEFO) 30 hari sebelum tanggal kedaluwarsa guna memblokir '
        'penjualan *batch* kritis di kasir, serta menambahkan mekanisme Retur PBF (*Return to Supplier*) pada modul '
        'penyesuaian stok. Memasuki minggu kedua, Penulis menyempurnakan layanan resep dokter yang mencakup validasi '
        'obat wajib resep, penebusan resep penuh maupun sebagian (*Partial Dispensing*), pembuatan dokumen *Copy Resep* '
        'dalam format PDF, serta pencetakan etiket obat bagi pasien. Pada minggu ketiga, Penulis mengintegrasikan '
        'layanan ekstraksi dokumen berbasis kecerdasan buatan lokal menggunakan Ollama dengan model *Vision-LLM* '
        'qwen2.5vl:3b untuk pembacaan faktur pembelian PBF dan qwen2.5vl:7b untuk pembacaan foto resep dokter disertai '
        'verifikasi *Human-in-the-Loop*, serta model teks qwen2.5:3b untuk fitur Cari Gejala (*Smart Symptom Search*) '
        'di kasir POS dan Analisis Bisnis AI pada halaman laporan pembukuan. Pada minggu keempat hingga penutupan '
        'magang tanggal 4 Januari 2027, Penulis menyelesaikan laporan penjualan, Harga Pokok Penjualan (HPP), laba '
        'bersih, buku besar mutasi stok, *Audit Log* permanen, pelaksanaan audit keamanan (*security audit*), '
        'pengujian otomatis menyeluruh sebanyak 152 pengujian PHPUnit (*Feature* dan *Unit Test*), serta penyusunan '
        'dokumentasi akhir proyek magang.'
    )
    set_paragraph_markup(p_bulan5, bulan5_text)
    print('[3] Sub-bab 3.2.5: Aktivitas Bulan Ke-5 disinkronkan dengan implementasi aktual MediSync.')

    # =========================================================================
    # (4) Sub-bab 3.5: Perkaya Landasan Teori (6 paragraf, sitasi IEEE [1]-[16])
    # =========================================================================
    p_teori1 = find_paragraph(
        doc,
        lambda p: 'Pada sisi arsitektur perangkat lunak, aplikasi dibangun menggunakan pola Model-View-Controller' in p.text,
        'Sub-bab 3.5 Paragraf 1'
    )
    p_teori2 = find_paragraph(
        doc,
        lambda p: 'Pengembangan sistem informasi manajemen inventaris dan operasional apotek MediSync berlandaskan' in p.text,
        'Sub-bab 3.5 Paragraf 2'
    )
    teori_pPr = copy.deepcopy(p_teori1._p.find(qn('w:pPr')))

    teori_paragraphs = [
        (
            'Pengembangan sistem informasi manajemen apotek berbasis *web* merupakan langkah strategis untuk '
            'menggantikan pencatatan transaksi manual yang rentan terhadap kesalahan perhitungan, selisih kartu stok, '
            'dan keterlambatan pelaporan manajerial [1], [2]. Digitalisasi operasional kefarmasian yang mengintegrasikan '
            'pengelolaan katalog obat, pengadaan dari pemasok, pencatatan penjualan kasir, serta pembatasan hak akses '
            'petugas terbukti meningkatkan efisiensi kerja dan akurasi laporan keuangan apotek [3], [4]. Di Indonesia, '
            'penyelenggaraan pelayanan kefarmasian di apotek—meliputi pengelolaan sediaan farmasi, pelayanan resep, '
            'pencatatan mutasi, dan pelaporan obat—wajib mengacu pada Peraturan Menteri Kesehatan Republik Indonesia '
            'Nomor 73 Tahun 2016 tentang Standar Pelayanan Kefarmasian di Apotek guna menjamin mutu dan keselamatan '
            'pasien [16].'
        ),
        (
            'Pada aspek pengendalian persediaan sediaan farmasi, metode *First Expired First Out* (FEFO) menjadi '
            'pendekatan utama karena memprioritaskan pengeluaran *batch* obat berdasarkan tanggal kedaluwarsa terdekat '
            'tanpa bergantung pada urutan waktu penerimaan barang di gudang [5]. Penerapan metode FEFO yang dipadukan '
            'dengan indikator ambang batas stok minimum serta notifikasi peringatan dini kedaluwarsa secara efektif '
            'menekan risiko kerugian akibat obat rusak atau melewati masa layak konsumsi [5], [6]. Implementasi algoritma '
            'pengurutan kedaluwarsa secara *ascending* pada aplikasi *web* apotek memungkinkan pemotongan stok lintas-*batch* '
            'berjalan otomatis dan transparan sekaligus mempermudah pemantauan *batch* kritis oleh apoteker [7].'
        ),
        (
            'Dari sisi arsitektur perangkat lunak *web* modern, kombinasi *framework* Laravel pada sisi *backend* dan '
            '*library* React pada sisi *frontend* menawarkan struktur kode yang modular, reaktif, dan mudah dipelihara '
            'untuk aplikasi bisnis berskala produksi [8]. Pada MediSync, pola *Model-View-Controller* (MVC) diperluas '
            'dengan *Service Layer* dan *Repository Pattern* pada Laravel 12 serta dijembatani Inertia.js agar antarmuka '
            'berjalan responsif layaknya *Single-Page Application* (SPA). Untuk menjaga keamanan sistem informasi dari '
            'akses tidak sah maupun permintaan berlebih, penerapan *Role-Based Access Control* (RBAC) yang memisahkan '
            'wewenang peran pengguna beserta mekanisme *rate limiting* pada Laravel 12 menjadi praktik standar yang '
            'terbukti meningkatkan ketahanan aplikasi [9].'
        ),
        (
            'Pemilihan sistem manajemen basis data relasional (*Relational Database Management System*) sangat menentukan '
            'integritas transaksi dan performa kueri pada sistem persediaan apotek. Studi komparatif kinerja basis data '
            'relasional pada aplikasi *web* berbasis Laravel menunjukkan bahwa PostgreSQL memiliki keandalan tinggi '
            'dalam menangani transaksi ACID, relasi tabel kompleks, serta operasi penggabungan data (*join*) [10]. '
            'Dukungan penguncian baris (*row-level locking* melalui *SELECT FOR UPDATE*) dan indeks unik parsial pada '
            'PostgreSQL dimanfaatkan secara langsung di MediSync untuk mencegah kondisi balap (*race condition*) saat '
            'pemotongan stok FEFO dan pembukaan sesi *shift* kasir secara bersamaan.'
        ),
        (
            'Tahap analisis dan perancangan sistem informasi apotek memerlukan pemodelan visual yang terstandarisasi '
            'menggunakan *Unified Modeling Language* (UML) seperti *Use Case Diagram* serta pemodelan data relasional '
            '*Entity Relationship Diagram* (ERD) untuk menjamin keselarasan kebutuhan fungsional dan skema basis data '
            'sebelum implementasi [11]. Selanjutnya, verifikasi kesesuaian fungsionalitas perangkat lunak dilakukan '
            'melalui *Black-Box Testing* dengan teknik *Equivalence Partitioning* guna mengelompokkan kelas masukan valid '
            'dan tidak valid pada setiap formulir transaksi [12]. Kombinasi *Equivalence Partitioning* dengan *Boundary '
            'Value Analysis* melengkapi pengujian batas nilai numerik—seperti kuantitas stok, ambang hari karantina FEFO, '
            'dan nominal rekonsiliasi kasir—agar galat logika dapat dideteksi sejak dini [13].'
        ),
        (
            'Sebagai penguatan inovasi otomasi layanan kefarmasian, pemanfaatan kecerdasan buatan (*Artificial '
            'Intelligence*) melalui *Optical Character Recognition* (OCR) berbasis jaringan saraf tiruan terbukti mampu '
            'meningkatkan akurasi pembacaan dokumen resep medis cetak maupun tulisan tangan serta menekan risiko '
            'kesalahan pengobatan (*medication error*) akibat entri manual [14]. Selain itu, pendekatan ekstraksi '
            'informasi kunci (*Key Information Extraction*) berbasis *Large Language Model* (LLM) dengan teknik *prompt '
            'engineering* terstruktur memungkinkan konversi dokumen faktur dan nota pembelian menjadi data terstruktur '
            'secara cepat dan presisi [15]. Konsep ini melandasi arsitektur ekstraksi dokumen *Vision-LLM* lokal '
            'berbasis Ollama pada MediSync yang dilengkapi verifikasi *Human-in-the-Loop* oleh petugas apotek.'
        ),
    ]

    set_paragraph_markup(p_teori1, teori_paragraphs[0])
    set_paragraph_markup(p_teori2, teori_paragraphs[1])
    anchor = p_teori2
    for tp in teori_paragraphs[2:]:
        anchor = insert_paragraph_after(anchor, tp, template_pPr=teori_pPr)
    print('[4] Sub-bab 3.5: Landasan Teori diperkaya menjadi 6 paragraf dengan sitasi IEEE [1]-[16].')

    # =========================================================================
    # (5a) Bab IV: Hapus 2 paragraf Simpulan & Saran nyasar di bawah Gambar 4.2
    # =========================================================================
    p_nyasar1 = find_paragraph(
        doc,
        lambda p: 'Berdasarkan pelaksanaan kegiatan Magang Industri pada CV. Tri Nusa Teknologi serta hasil perancangan' in p.text,
        'Paragraf Simpulan nyasar di bawah Gambar 4.2'
    )
    p_nyasar2 = find_paragraph(
        doc,
        lambda p: 'Untuk pengembangan sistem MediSync pada tahap berikutnya, disarankan agar fitur penginputan data faktur' in p.text,
        'Paragraf Saran nyasar di bawah Gambar 4.2'
    )
    remove_paragraph(p_nyasar1)
    remove_paragraph(p_nyasar2)
    print('[5a] 2 paragraf Simpulan & Saran nyasar di bawah Gambar 4.2 berhasil dihapus.')

    # =========================================================================
    # (5b) Bab IV: Sisipkan sub-judul Tahap 5 & Tahap 6 memakai style Heading 3 (sama dengan 4.2.4)
    # =========================================================================
    p_tahap4_h = find_paragraph(
        doc,
        lambda p: p.text.strip().startswith('Tahap 4:'),
        'Heading Tahap 4'
    )
    p_tahap5_body = find_paragraph(
        doc,
        lambda p: p.text.strip().startswith('Tahap kelima menetapkan pengenal unik baris'),
        'Isi Tahap 5'
    )
    p_tahap6_body = find_paragraph(
        doc,
        lambda p: p.text.strip().startswith('Tahap keenam menetapkan kunci tamu'),
        'Isi Tahap 6'
    )
    h3_pPr = p_tahap4_h._p.find(qn('w:pPr'))
    insert_paragraph_before(p_tahap5_body, 'Tahap 5: Penentuan Primary Key (PK)', template_pPr=h3_pPr)
    insert_paragraph_before(p_tahap6_body, 'Tahap 6: Penentuan Foreign Key (FK)', template_pPr=h3_pPr)
    print('[5b] Sub-judul Tahap 5 & Tahap 6 disisipkan menggunakan style Heading 3 yang identik dengan 4.2.4.')

    # =========================================================================
    # (5c) Hapus semua karakter backtick (`) & perbaiki typo spasi caption
    # =========================================================================
    bt_removed = 0
    for p in doc.paragraphs:
        bt_removed += strip_backticks_in_element(p._p)
    for t in doc.tables:
        bt_removed += strip_backticks_in_element(t._tbl)

    # Fix caption spacing typos without disturbing SEQ fields or bookmarks
    p_cap_g43 = find_paragraph(
        doc,
        lambda p: p.style.name == 'Caption' and 'Antarmuka Halaman Masuk (Login)' in p.text,
        'Caption Gambar 4.3'
    )
    for t_el in p_cap_g43._p.iter(qn('w:t')):
        if t_el.text == 'Antarmuka':
            t_el.text = ' Antarmuka'
            t_el.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
            break

    p_cap_t421 = find_paragraph(
        doc,
        lambda p: p.style.name == 'Caption' and 'Hasil Pengujian Fungsional (Black-Box Testing)' in p.text,
        'Caption Table 4 21'
    )
    for t_el in p_cap_t421._p.iter(qn('w:t')):
        if t_el.text and t_el.text.startswith('Hasil'):
            t_el.text = ' ' + t_el.text
            t_el.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
            break

    # Also fix cached Daftar Gambar / Daftar Tabel entries for those two typos
    for p in doc.paragraphs:
        if p.style.name == 'table of figures':
            for t_el in p._p.iter(qn('w:t')):
                if t_el.text and '3Antarmuka' in t_el.text:
                    t_el.text = t_el.text.replace('3Antarmuka', '3 Antarmuka')
                if t_el.text and '21Hasil' in t_el.text:
                    t_el.text = t_el.text.replace('21Hasil', '21 Hasil')
    print(f'[5c] Menghapus {bt_removed} karakter backtick (`) dan memperbaiki typo spasi caption Gambar 4.3 & Tabel 4.21.')

    # =========================================================================
    # (5d) Ganti screenshot lama di Bab 4.3.1 (Gambar 4.3 s.d. 4.12) & perbarui Tabel 4.21
    # =========================================================================
    caption_to_screenshot = [
        ('Antarmuka Halaman Masuk (Login) Pengguna MediSync', '01_login.png'),
        ('Antarmuka Dashboard Utama dan Ringkasan Peringatan Dini Apotek', '03_dashboard.png'),
        ('Antarmuka Pengelolaan Data Master Obat dan Satuan Sediaan', '09_master_obat.png'),
        ('Antarmuka Pencatatan Faktur Pembelian Pemasok PBF', '10_faktur_pembelian.png'),
        ('Antarmuka Monitoring Batch dan Peringatan Kedaluwarsa Metode FEFO', '11_monitoring_batch_fefo.png'),
        ('Antarmuka Modul Stock Opname dan Penyesuaian Selisih Stok', '12_stock_opname.png'),
        ('Antarmuka Layanan Pencatatan dan Penebusan Resep Dokter', '15_resep_masuk.png'),
        ('Antarmuka Modul Kasir Point of Sale (POS) dan Manajemen Shift', '14_pos_kasir.png'),
        # Gambar 4.11 (Tampilan Bukti Cetak Struk) dipertahankan karena sudah sesuai struk Light Mode
        ('Antarmuka Laporan Penjualan, HPP, dan Audit Trail Aktivitas Sistem', '17_laporan_pembukuan.png'),
    ]

    paras = doc.paragraphs
    replaced_imgs = 0
    for cap_substr, fname in caption_to_screenshot:
        img_file = SCREENSHOT_DIR / fname
        if not img_file.exists():
            raise FileNotFoundError(f'Screenshot missing: {img_file}')
        found_idx = None
        for idx, p in enumerate(paras):
            if p.style.name == 'Caption' and cap_substr in p.text:
                found_idx = idx
                break
        if found_idx is None or found_idx == 0:
            raise RuntimeError(f'Caption not found for image replacement: {cap_substr}')
        img_p = paras[found_idx - 1]
        replace_image_in_paragraph(doc, img_p, img_file)
        replaced_imgs += 1

    # Update intro paragraph before Table 4.21 to mention 152 PHPUnit tests & latest features
    p_bb_intro = find_paragraph(
        doc,
        lambda p: 'pengujian otomatis menggunakan PHPUnit Feature Test' in p.text,
        'Intro Tabel 4.21 Black-Box Testing'
    )
    set_paragraph_markup(
        p_bb_intro,
        'Untuk memastikan seluruh fitur utama berjalan sesuai dengan spesifikasi kebutuhan tanpa galat logika, '
        'dilakukan pengujian fungsional menggunakan metode *Black-Box Testing* (*Equivalence Partitioning* dan '
        '*Boundary Value Analysis*) serta 152 pengujian otomatis menggunakan PHPUnit (*Feature* dan *Unit Test*) '
        'dengan data simulasi apotek sebanyak lima belas jenis obat, tiga pemasok, lima lokasi rak, dan dua puluh '
        'lima *product batch*. Pengujian mencakup validasi hak akses peran pengguna, pencatatan faktur pembelian PBF, '
        'pengurutan prioritas FEFO lintas-*batch*, karantina 30 hari sebelum kedaluwarsa, Retur PBF, ekstraksi dokumen '
        'AI lokal berbasis Ollama, cetak *Copy Resep* PDF dan etiket, audit keamanan, serta rekonsiliasi *shift* kasir. '
        'Ringkasan skenario dan hasil pengujian disajikan pada Tabel 4.21.'
    )

    # Update Table 4.21 (last table, index 23)
    t_bb = doc.tables[-1]
    # Update existing row 5 (FEFO quarantine 30 days)
    row5_cell2 = t_bb.rows[5].cells[2].paragraphs[0]
    set_paragraph_markup(
        row5_cell2,
        'Sistem memblokir pemilihan dan transaksi pada *batch* yang sudah kedaluwarsa maupun berumur simpan '
        '≤ 30 hari (status karantina FEFO) serta memfasilitasi pemrosesan Retur PBF.'
    )
    # Update existing row 7 (Resep + Copy Resep PDF + Etiket)
    row7_cell2 = t_bb.rows[7].cells[2].paragraphs[0]
    set_paragraph_markup(
        row7_cell2,
        'Dokumen resep dapat ditarik ke keranjang POS untuk penebusan penuh atau parsial, menghasilkan cetak '
        '*Copy Resep* PDF dan etiket obat, serta memperbarui status resep otomatis.'
    )
    # Append 4 new rows covering latest implemented features
    new_bb_rows = [
        [
            '9',
            'Ekstraksi Dokumen AI Lokal (Ollama *Vision-LLM*)',
            'Foto faktur pembelian PBF (qwen2.5vl:3b) dan resep dokter (qwen2.5vl:7b) diekstrak ke format JSON '
            'terstruktur dengan pencocokan katalog obat serta verifikasi *Human-in-the-Loop*.',
            'Valid',
        ],
        [
            '10',
            'Cari Gejala POS & Analisis Bisnis AI (Ollama qwen2.5:3b)',
            'Fitur *Smart Symptom Search* merekomendasikan kandidat obat dari keluhan pasien di kasir POS, '
            'sementara panel Analisis AI menyusun ringkasan performa omzet dan stok pada laporan.',
            'Valid',
        ],
        [
            '11',
            'Retur PBF (*Return to Supplier*) & Pemulihan Stok',
            'Pencatatan retur *batch* kritis/rusak ke pemasok mengurangi saldo *product_batches* secara atomik '
            'dan tercatat pada riwayat penyesuaian stok serta *Audit Log*.',
            'Valid',
        ],
        [
            '12',
            'Audit Keamanan & Pengujian Otomatis PHPUnit',
            'Proteksi *rate limiting*, otorisasi *policy*, dan *row locking* terverifikasi lulus bersama seluruh '
            '152 skenario pengujian otomatis PHPUnit (*Feature* dan *Unit Test*).',
            'Valid',
        ],
    ]
    for r_vals in new_bb_rows:
        append_table_row_styled(t_bb, r_vals)
    print(f'[5d] {replaced_imgs} screenshot Bab 4.3.1 diperbarui (Gambar 4.11 struk dipertahankan) & Tabel 4.21 diperluas menjadi 12 skenario.')

    # =========================================================================
    # (6) Bab V (5.1 Simpulan & 5.2 Saran) & Daftar Pustaka (IEEE [1]-[16])
    # =========================================================================
    p_simpulan_tpl = find_paragraph(
        doc,
        lambda p: 'Tuliskan kesimpulan baik mengenai proses pelaksanaan magang' in p.text,
        'Template 5.1 Simpulan'
    )
    list_pPr = make_hanging_pPr(left=720, hanging=360, line=360, after=120)
    simpulan_points = [
        '1.\tPelaksanaan program Magang Industri selama lima bulan (4 Agustus 2026 hingga 4 Januari 2027) di CV. Tri Nusa Teknologi memberikan pengalaman rekayasa perangkat lunak profesional secara langsung dalam alur kerja *full-stack web development*, mulai dari analisis kebutuhan, perancangan basis data, penerapan standar kode modular, hingga pengujian kualitas sistem.',
        '2.\tSistem Informasi Manajemen Inventaris dan Operasional Apotek berbasis *web* (MediSync) berhasil dirancang dan diimplementasikan menggunakan arsitektur berlapis Laravel 12, React dengan Inertia.js, Tailwind CSS, serta PostgreSQL yang mencakup manajemen data master, pembelian faktur PBF, layanan resep, kasir *Point of Sale* (POS), rekonsiliasi *shift* kasir, laporan keuangan, dan *Audit Log* permanen.',
        '3.\tPenerapan metode *First Expired First Out* (FEFO) yang didukung pemotongan stok lintas-*batch* pada tabel sale_detail_batches, aturan karantina otomatis 30 hari sebelum kedaluwarsa, serta fitur Retur PBF mampu menjaga ketertelusuran *batch*, mencegah penjualan obat berisiko kedaluwarsa, dan menjamin ketepatan perhitungan Harga Pokok Penjualan (HPP).',
        '4.\tIntegrasi kecerdasan buatan lokal berbasis Ollama (qwen2.5vl:3b, qwen2.5vl:7b, dan qwen2.5:3b) berhasil mempercepat proses ekstraksi dokumen faktur pembelian dan foto resep dokter dengan verifikasi *Human-in-the-Loop*, serta menghadirkan fitur Cari Gejala di kasir dan Analisis Bisnis AI pada modul pelaporan tanpa ketergantungan pada API berbayar eksternal.',
        '5.\tBerdasarkan pengujian fungsional *Black-Box Testing* pada dua belas skenario operasional utama dan 152 pengujian otomatis PHPUnit (*Feature* dan *Unit Test*), seluruh fitur inti, pembatasan hak akses *Role-Based Access Control* (RBAC), dan keamanan transaksi basis data berjalan valid sesuai rancangan.',
    ]
    old_s_pPr = p_simpulan_tpl._p.find(qn('w:pPr'))
    if old_s_pPr is not None:
        p_simpulan_tpl._p.remove(old_s_pPr)
    p_simpulan_tpl._p.insert(0, copy.deepcopy(list_pPr))
    set_paragraph_markup(p_simpulan_tpl, simpulan_points[0])
    anchor = p_simpulan_tpl
    for sp in simpulan_points[1:]:
        anchor = insert_paragraph_after(anchor, sp, template_pPr=list_pPr)

    p_saran_tpl = find_paragraph(
        doc,
        lambda p: 'Tuliskan saran baik mengenai proses pelaksanaan magang di perusahaan' in p.text,
        'Template 5.2 Saran'
    )
    saran_points = [
        '1.\tBagi CV. Tri Nusa Teknologi, diharapkan dokumentasi standar alur kerja pengembangan (*coding convention*) dan templat pengujian otomatis terus dipertahankan serta diperluas untuk memudahkan orientasi mahasiswa magang maupun pengembang baru pada proyek-proyek produk kesehatan selanjutnya.',
        '2.\tPada tahap pengembangan lanjutan maupun penelitian skripsi, disarankan dilakukan evaluasi kuantitatif yang lebih mendalam terhadap akurasi ekstraksi per kolom (*field-level accuracy*) dan latensi inferensi model *Vision-LLM* lokal (qwen2.5vl:3b dan qwen2.5vl:7b) menggunakan korpus citra faktur PBF serta resep dokter tulisan tangan yang lebih beragam.',
        '3.\tUntuk mendukung ekspansi operasional apotek berjaringan, MediSync dapat dikembangkan lebih lanjut dengan fitur sinkronisasi transfer stok antar-cabang (*inter-branch stock transfer*) serta integrasi notifikasi pengadaan otomatis berbasis peramalan kebutuhan stok (*demand forecasting*).',
        '4.\tGuna meningkatkan kepatuhan regulasi kesehatan nasional jangka panjang, sistem direkomendasikan untuk diintegrasikan dengan platform SATUSEHAT Kementerian Kesehatan RI serta pemindai *barcode* 2D BPOM secara langsung.',
    ]
    old_sr_pPr = p_saran_tpl._p.find(qn('w:pPr'))
    if old_sr_pPr is not None:
        p_saran_tpl._p.remove(old_sr_pPr)
    p_saran_tpl._p.insert(0, copy.deepcopy(list_pPr))
    set_paragraph_markup(p_saran_tpl, saran_points[0])
    anchor = p_saran_tpl
    for sr in saran_points[1:]:
        anchor = insert_paragraph_after(anchor, sr, template_pPr=list_pPr)

    # Populate DAFTAR PUSTAKA (after P with 'DAFTAR PUSTAKA')
    p_dp = find_paragraph(
        doc,
        lambda p: p.text.strip() == 'DAFTAR PUSTAKA',
        'Heading DAFTAR PUSTAKA'
    )
    # Remove excess empty paragraphs right after DAFTAR PUSTAKA up to Lampiran heading
    all_paras_after_dp = doc.paragraphs
    dp_idx = next(i for i, p in enumerate(all_paras_after_dp) if p._p is p_dp._p)
    empty_to_remove = []
    for cand in all_paras_after_dp[dp_idx + 1:]:
        if cand.style.name == 'Heading 1' and 'Lampiran' in cand.text:
            break
        if not cand.text.strip() and 'w:br' not in cand._p.xml and 'sectPr' not in cand._p.xml:
            empty_to_remove.append(cand)
    # Keep 1 spacer paragraph if needed, remove the rest
    for ep in empty_to_remove[1:]:
        remove_paragraph(ep)

    dp_pPr = make_hanging_pPr(left=540, hanging=540, line=276, after=120)
    ieee_refs = [
        '[1]\tM. Khulaimi and M. Syawaludin, "Rancang Bangun Sistem Informasi Manajemen Apotek Berbasis Web (Study Kasus : Apotek Aya Farma)," *Jurnal Surya Teknika*, vol. 10, no. 2, pp. 852–857, 2023, doi: 10.37859/jst.v10i2.6337.',
        '[2]\tT. Rahmadani, A. Haris, and Hendri, "Perancangan Sistem Informasi Penjualan Pada Apotek Mitra Sehat Berbasis Web," *Jurnal Manajemen Teknologi dan Sistem Informasi (JMS)*, vol. 3, no. 1, pp. 303–312, 2023, doi: 10.33998/jms.2023.3.1.787.',
        '[3]\tG. Perdana, A. Cahyo, and A. A. R. Awaludin, "Sistem Informasi Pengolahan Penjualan dan Persediaan Obat pada Apotek Fifa," *Jurnal Riset dan Aplikasi Mahasiswa Informatika (JRAMI)*, vol. 4, no. 02, pp. 203–210, 2023, doi: 10.30998/jrami.v4i02.5395.',
        '[4]\tN. K. Artarini, N. M. Estiyanti, and A. A. I. I. Paramitha, "Analisis Dan Perancagan Sistem Informasi Penjualan dan Pengelolaan Persediaan Obat Pada Apotek," *Jutisi: Jurnal Ilmiah Teknik Informatika dan Sistem Informasi*, vol. 11, no. 2, p. 423, 2022, doi: 10.35889/jutisi.v11i2.931.',
        '[5]\tN. P. Evykasari, E. Darmanto, and S. Muzid, "Sistem Informasi Manajemen Persediaan Obat di Apotek Jekulo Menggunakan Metode FEFO dan ROP," *JEKIN - Jurnal Teknik Informatika*, vol. 5, no. 2, pp. 936–949, 2025, doi: 10.58794/jekin.v5i2.1618.',
        '[6]\tY. Y. Br Karo and F. R. Lubis, "Perancangan Sistem Informasi Notifikasi Kadaluwarsa Obat pada Apotek Berkah Jaya dengan Metode First Expired First Out (FEFO)," *Jurnal Mahasiswa Sistem Informasi (JMSI)*, vol. 7, no. 1, pp. 49–59, 2025, doi: 10.24127/jmsi.v7i1.10382.',
        '[7]\tP. Purnamasari and D. R. Nursamsi, "Sistem Informasi Manajemen Stok Obat Berbasis Web Menggunakan Algoritma FEFO pada Apotek Zema," *ZONAsi: Jurnal Sistem Informasi*, vol. 8, no. 3, pp. 1081–1095, 2026, doi: 10.31849/kej85805.',
        '[8]\tF. P. E. Putra, R. W. Efendi, A. B. Tamam, and W. A. Pramadi, "Tren dan Praktik Terbaik dalam Pengembangan Web Berbasis API : Kajian Literatur terhadap Framework Laravel dan React," *Infomatek*, vol. 27, no. 1, pp. 165–178, 2025, doi: 10.23969/infomatek.v27i1.25122.',
        '[9]\tT. Mary and N. Febriyani, "Peningkatan Keamanan Sistem Informasi Berbasis Laravel 12 dengan Rate Limiting dan Role-Based Access Control (RBAC)," *Jurnal Teknologi dan Sistem Informasi Bisnis*, vol. 7, no. 3, pp. 473–481, 2025, doi: 10.47233/jteksis.v7i3.1976.',
        '[10]\tR. Wodyk and M. Skublewska-Paszkowska, "Performance comparison of relational databases SQL Server, MySQL and PostgreSQL using a web application and the Laravel framework," *Journal of Computer Sciences Institute*, vol. 17, pp. 358–364, 2020, doi: 10.35784/jcsi.2279.',
        '[11]\tV. Y. P. Ardhana, "Perancangan Sistem Informasi Apotek Qamarul Huda Menggunakan Unified Modeling Language (UML)," *Jurnal Kesehatan Qamarul Huda*, vol. 9, no. 2, pp. 115–119, 2021, doi: 10.37824/jkqh.v9i2.2021.309.',
        '[12]\tA. S. Wulandari, A. Saepudin, M. P. Kinanti, Z. Sudesi, A. Saifudin, and Yulianti, "Pengujian Aplikasi Sistem Informasi Akademik Berbasis Web Menggunakan Metode Black Box Testing Equivalence Partitioning," *Jurnal Teknologi Sistem Informasi dan Aplikasi*, vol. 5, no. 2, p. 102, 2022, doi: 10.32493/jtsi.v5i2.17561.',
        '[13]\tA. Fadhilasari, H. E. Wahanani, and F. A. Akbar, "Equivalence Partitioning dan Boundary Value Analysis dalam Black Box Testing pada Platform E-Commerce Berbasis Web di Lima Benua," *JATI (Jurnal Mahasiswa Teknik Informatika)*, vol. 8, no. 3, pp. 3362–3367, 2024, doi: 10.36040/jati.v8i3.9673.',
        '[14]\tS. R. Gudi, "Enhancing Optical Character Recognition (OCR) Accuracy in Healthcare Prescription Processing using Artificial Neural Networks," *European Journal of Artificial Intelligence and Machine Learning*, vol. 4, no. 6, pp. 1–6, 2025, doi: 10.24018/ejai.2025.4.6.79.',
        '[15]\tL.-C. Chen, H.-T. Weng, M. S. Pardeshi, C.-M. Chen, R.-K. Sheu, and K.-C. Pai, "Evaluation of Prompt Engineering on the Performance of a Large Language Model in Document Information Extraction," *Electronics*, vol. 14, no. 11, Art. no. 2145, 2025, doi: 10.3390/electronics14112145.',
        '[16]\tKementerian Kesehatan Republik Indonesia, *Peraturan Menteri Kesehatan Republik Indonesia Nomor 73 Tahun 2016 tentang Standar Pelayanan Kefarmasian di Apotek*. Jakarta: Berita Negara Republik Indonesia Tahun 2017 Nomor 50, 2016.',
    ]

    anchor = p_dp
    for ref_txt in ieee_refs:
        anchor = insert_paragraph_after(anchor, ref_txt, template_pPr=dp_pPr)
    print('[6] Bab V (5.1 Simpulan & 5.2 Saran) dan Daftar Pustaka (16 referensi IEEE) berhasil diisi.')

    doc.save(DST_DOCX)
    print(f'[saved] {DST_DOCX} ({DST_DOCX.stat().st_size // 1024} KB)')

    # Verify RIS file presence & record count
    ris_text = RIS_PATH.read_text(encoding='utf-8')
    ty_count = len(re.findall(r'^TY  - ', ris_text, flags=re.M))
    er_count = len(re.findall(r'^ER  - ', ris_text, flags=re.M))
    do_count = len(re.findall(r'^DO  - 10\.', ris_text, flags=re.M))
    print(f'[7] RIS check ({RIS_PATH}): TY={ty_count}, ER={er_count}, DOIs={do_count}')


if __name__ == '__main__':
    main()
