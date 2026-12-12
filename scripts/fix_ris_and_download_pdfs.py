import html
import json
import re
import ssl
import urllib.parse
import urllib.request
from pathlib import Path

RIS_PATH = Path('docs/referensi_medisync.ris')
PDF_DIR = Path('docs/jurnal_pdf')
STATUS_MD = PDF_DIR / 'STATUS_UNDUH.md'

# Ordered [1] to [16] matching the exact new citation sequence in FINAL_3.docx
REFERENCES = [
    {
        'num': 1,
        'filename': '01_Kemenkes_2016_Permenkes_73_Standar_Pelayanan_Kefarmasian_Apotek.pdf',
        'short': 'Kemenkes RI (2016) — Permenkes No. 73 Tahun 2016',
        'doi': None,
        'landing_url': 'https://peraturan.bpk.go.id/Details/114626/permenkes-no-73-tahun-2016',
        'direct_candidates': [
            'https://peraturan.go.id/files/bn50-2017.pdf',
            'https://peraturan.bpk.go.id/Download/108415/Permenkes%20Nomor%2073%20Tahun%202016.pdf',
        ],
        'ris': [
            'TY  - STAT',
            'AU  - Kementerian Kesehatan Republik Indonesia',
            'TI  - Peraturan Menteri Kesehatan Republik Indonesia Nomor 73 Tahun 2016 tentang Standar Pelayanan Kefarmasian di Apotek',
            'PB  - Berita Negara Republik Indonesia Tahun 2017 Nomor 50',
            'CY  - Jakarta',
            'PY  - 2016',
            'UR  - https://peraturan.bpk.go.id/Details/114626/permenkes-no-73-tahun-2016',
            'N1  - Regulasi standar pelayanan kefarmasian di apotek di Indonesia (Permenkes RI No. 73 Tahun 2016)',
            'ER  - ',
        ],
    },
    {
        'num': 2,
        'filename': '02_Rahmadani_2023_SI_Penjualan_Apotek_Mitra_Sehat.pdf',
        'short': 'Rahmadani, Haris, & Hendri (2023)',
        'doi': '10.33998/jms.2023.3.1.787',
        'landing_url': 'https://ejournal.unama.ac.id/index.php/jms/article/view/787',
        'ris': [
            'TY  - JOUR',
            'AU  - Rahmadani, Triyani',
            'AU  - Haris, Abdul',
            'AU  - Hendri',
            'TI  - Perancangan Sistem Informasi Penjualan Pada Apotek Mitra Sehat Berbasis Web',
            'JO  - Jurnal Manajemen Teknologi Dan Sistem Informasi (JMS)',
            'T2  - Jurnal Manajemen Teknologi Dan Sistem Informasi (JMS)',
            'VL  - 3',
            'IS  - 1',
            'SP  - 303',
            'EP  - 312',
            'PY  - 2023',
            'DO  - 10.33998/jms.2023.3.1.787',
            'UR  - https://doi.org/10.33998/jms.2023.3.1.787',
            'ER  - ',
        ],
    },
    {
        'num': 3,
        'filename': '03_Evykasari_2025_SI_Persediaan_Obat_FEFO_dan_ROP.pdf',
        'short': 'Evykasari, Darmanto, & Muzid (2025)',
        'doi': '10.58794/jekin.v5i2.1618',
        'landing_url': 'https://rumahjurnal.or.id/index.php/JEKIN/article/view/1618',
        'ris': [
            'TY  - JOUR',
            'AU  - Evykasari, Nabila Pramesti',
            'AU  - Darmanto, Eko',
            'AU  - Muzid, Syafiul',
            'TI  - Sistem Informasi Manajemen Persediaan Obat di Apotek Jekulo Menggunakan Metode FEFO dan ROP',
            'JO  - JEKIN - Jurnal Teknik Informatika',
            'T2  - JEKIN - Jurnal Teknik Informatika',
            'VL  - 5',
            'IS  - 2',
            'SP  - 936',
            'EP  - 949',
            'PY  - 2025',
            'DO  - 10.58794/jekin.v5i2.1618',
            'UR  - https://doi.org/10.58794/jekin.v5i2.1618',
            'ER  - ',
        ],
    },
    {
        'num': 4,
        'filename': '04_Khulaimi_2023_Rancang_Bangun_SIM_Apotek_Aya_Farma.pdf',
        'short': 'Khulaimi & Syawaludin (2023)',
        'doi': '10.37859/jst.v10i2.6337',
        'landing_url': 'https://ejurnal.umri.ac.id/index.php/JST/article/view/6337',
        'ris': [
            'TY  - JOUR',
            'AU  - Khulaimi, Muhammad',
            'AU  - Syawaludin, Mufti',
            'TI  - Rancang Bangun Sistem Informasi Manajemen Apotek Berbasis Web (Study Kasus : Apotek Aya Farma)',
            'JO  - Jurnal Surya Teknika',
            'T2  - Jurnal Surya Teknika',
            'VL  - 10',
            'IS  - 2',
            'SP  - 852',
            'EP  - 857',
            'PY  - 2023',
            'DO  - 10.37859/jst.v10i2.6337',
            'UR  - https://doi.org/10.37859/jst.v10i2.6337',
            'ER  - ',
        ],
    },
    {
        'num': 5,
        'filename': '05_Perdana_2023_SI_Penjualan_dan_Persediaan_Obat_Apotek_Fifa.pdf',
        'short': 'Perdana, Cahyo, & Awaludin (2023)',
        'doi': '10.30998/jrami.v4i02.5395',
        'landing_url': 'https://jim.unindra.ac.id/index.php/jrami/article/view/5395',
        'ris': [
            'TY  - JOUR',
            'AU  - Perdana, Gilang',
            'AU  - Cahyo, Alqomari',
            'AU  - Awaludin, Aulia Ar Rakhman',
            'TI  - Sistem Informasi Pengolahan Penjualan dan Persediaan Obat pada Apotek Fifa',
            'JO  - Jurnal Riset dan Aplikasi Mahasiswa Informatika (JRAMI)',
            'T2  - Jurnal Riset dan Aplikasi Mahasiswa Informatika (JRAMI)',
            'VL  - 4',
            'IS  - 02',
            'SP  - 203',
            'EP  - 210',
            'PY  - 2023',
            'DO  - 10.30998/jrami.v4i02.5395',
            'UR  - https://doi.org/10.30998/jrami.v4i02.5395',
            'ER  - ',
        ],
    },
    {
        'num': 6,
        'filename': '06_Artarini_2022_Analisis_Perancangan_SI_Penjualan_Persediaan_Apotek.pdf',
        'short': 'Artarini, Estiyanti, & Paramitha (2022)',
        'doi': '10.35889/jutisi.v11i2.931',
        'landing_url': 'http://ojs.stmik-banjarbaru.ac.id/index.php/jutisi/article/view/931',
        'ris': [
            'TY  - JOUR',
            'AU  - Artarini, Ni Kadek',
            'AU  - Estiyanti, Ni Made',
            'AU  - Paramitha, A. A. Istri Ita',
            'TI  - Analisis Dan Perancagan Sistem Informasi Penjualan dan Pengelolaan Persediaan Obat Pada Apotek',
            'JO  - Jutisi: Jurnal Ilmiah Teknik Informatika dan Sistem Informasi',
            'T2  - Jutisi: Jurnal Ilmiah Teknik Informatika dan Sistem Informasi',
            'VL  - 11',
            'IS  - 2',
            'SP  - 423',
            'PY  - 2022',
            'DO  - 10.35889/jutisi.v11i2.931',
            'UR  - https://doi.org/10.35889/jutisi.v11i2.931',
            'ER  - ',
        ],
    },
    {
        'num': 7,
        'filename': '07_BrKaro_2025_SI_Notifikasi_Kadaluwarsa_Obat_FEFO.pdf',
        'short': 'Br Karo & Lubis (2025)',
        'doi': '10.24127/jmsi.v7i1.10382',
        'landing_url': 'https://scholar.ummetro.ac.id/index.php/JMSI/article/view/10382',
        'ris': [
            'TY  - JOUR',
            'AU  - Br Karo, Yurika Yulistina',
            'AU  - Lubis, Fachrul Rozi',
            'TI  - Perancangan Sistem Informasi Notifikasi Kadaluwarsa Obat pada Apotek Berkah Jaya dengan Metode First Expired First Out (FEFO)',
            'JO  - Jurnal Mahasiswa Sistem Informasi (JMSI)',
            'T2  - Jurnal Mahasiswa Sistem Informasi (JMSI)',
            'VL  - 7',
            'IS  - 1',
            'SP  - 49',
            'EP  - 59',
            'PY  - 2025',
            'DO  - 10.24127/jmsi.v7i1.10382',
            'UR  - https://doi.org/10.24127/jmsi.v7i1.10382',
            'ER  - ',
        ],
    },
    {
        'num': 8,
        'filename': '08_Purnamasari_2026_SIM_Stok_Obat_Algoritma_FEFO_Apotek_Zema.pdf',
        'short': 'Purnamasari & Nursamsi (2026)',
        'doi': '10.31849/kej85805',
        'landing_url': 'https://journal.unilak.ac.id/index.php/zn/article/view/33504',
        'ris': [
            'TY  - JOUR',
            'AU  - Purnamasari, Putri',
            'AU  - Nursamsi, Dede Rizal',
            'TI  - Sistem Informasi Manajemen Stok Obat Berbasis Web Menggunakan Algoritma FEFO pada Apotek Zema',
            'JO  - ZONAsi: Jurnal Sistem Informasi',
            'T2  - ZONAsi: Jurnal Sistem Informasi',
            'VL  - 8',
            'IS  - 3',
            'SP  - 1081',
            'EP  - 1095',
            'PY  - 2026',
            'DO  - 10.31849/kej85805',
            'UR  - https://doi.org/10.31849/kej85805',
            'ER  - ',
        ],
    },
    {
        'num': 9,
        'filename': '09_Putra_2025_Pengembangan_Web_API_Laravel_dan_React.pdf',
        'short': 'Putra, Efendi, Tamam, & Pramadi (2025)',
        'doi': '10.23969/infomatek.v27i1.25122',
        'landing_url': 'https://journal.unpas.ac.id/index.php/infomatek/article/view/25122',
        'ris': [
            'TY  - JOUR',
            'AU  - Putra, Fauzan Prasetyo Eka',
            'AU  - Efendi, Reynal Widya',
            'AU  - Tamam, Alief Badrit',
            'AU  - Pramadi, Walid Agel',
            'TI  - Tren dan Praktik Terbaik dalam Pengembangan Web Berbasis API : Kajian Literatur terhadap Framework Laravel dan React',
            'JO  - Infomatek',
            'T2  - Infomatek',
            'VL  - 27',
            'IS  - 1',
            'SP  - 165',
            'EP  - 178',
            'PY  - 2025',
            'DO  - 10.23969/infomatek.v27i1.25122',
            'UR  - https://doi.org/10.23969/infomatek.v27i1.25122',
            'ER  - ',
        ],
    },
    {
        'num': 10,
        'filename': '10_Mary_2025_Keamanan_SI_Laravel_12_Rate_Limiting_RBAC.pdf',
        'short': 'Mary & Febriyani (2025)',
        'doi': '10.47233/jteksis.v7i3.1976',
        'landing_url': 'https://jurnal.unidha.ac.id/index.php/jteksis/article/view/1976',
        'ris': [
            'TY  - JOUR',
            'AU  - Mary, Thomson',
            'AU  - Febriyani, Nia',
            'TI  - Peningkatan Keamanan Sistem Informasi Berbasis Laravel 12 dengan Rate Limiting dan Role-Based Access Control (RBAC)',
            'JO  - Jurnal Teknologi Dan Sistem Informasi Bisnis',
            'T2  - Jurnal Teknologi Dan Sistem Informasi Bisnis',
            'VL  - 7',
            'IS  - 3',
            'SP  - 473',
            'EP  - 481',
            'PY  - 2025',
            'DO  - 10.47233/jteksis.v7i3.1976',
            'UR  - https://doi.org/10.47233/jteksis.v7i3.1976',
            'ER  - ',
        ],
    },
    {
        'num': 11,
        'filename': '11_Wodyk_2020_Performance_Comparison_PostgreSQL_Laravel.pdf',
        'short': 'Wodyk & Skublewska-Paszkowska (2020)',
        'doi': '10.35784/jcsi.2279',
        'landing_url': 'https://ph.pollub.pl/index.php/jcsi/article/view/2279',
        'ris': [
            'TY  - JOUR',
            'AU  - Wodyk, Rafa\u0142',
            'AU  - Skublewska-Paszkowska, Maria',
            'TI  - Performance comparison of relational databases SQL Server, MySQL and PostgreSQL using a web application and the Laravel framework',
            'JO  - Journal of Computer Sciences Institute',
            'T2  - Journal of Computer Sciences Institute',
            'VL  - 17',
            'SP  - 358',
            'EP  - 364',
            'PY  - 2020',
            'DO  - 10.35784/jcsi.2279',
            'UR  - https://doi.org/10.35784/jcsi.2279',
            'ER  - ',
        ],
    },
    {
        'num': 12,
        'filename': '12_Gudi_2025_Enhancing_OCR_Accuracy_Healthcare_Prescription.pdf',
        'short': 'Gudi (2025)',
        'doi': '10.24018/ejai.2025.4.6.79',
        'landing_url': 'https://eu-opensci.org/index.php/ejai/article/view/1079',
        'ris': [
            'TY  - JOUR',
            'AU  - Gudi, Srikanth Reddy',
            'TI  - Enhancing Optical Character Recognition (OCR) Accuracy in Healthcare Prescription Processing using Artificial Neural Networks',
            'JO  - European Journal of Artificial Intelligence and Machine Learning',
            'T2  - European Journal of Artificial Intelligence and Machine Learning',
            'VL  - 4',
            'IS  - 6',
            'SP  - 1',
            'EP  - 6',
            'PY  - 2025',
            'DO  - 10.24018/ejai.2025.4.6.79',
            'UR  - https://doi.org/10.24018/ejai.2025.4.6.79',
            'ER  - ',
        ],
    },
    {
        'num': 13,
        'filename': '13_Chen_2025_Prompt_Engineering_LLM_Document_Extraction.pdf',
        'short': 'Chen et al. (2025)',
        'doi': '10.3390/electronics14112145',
        'landing_url': 'https://www.mdpi.com/2079-9292/14/11/2145',
        'direct_candidates': [
            'https://www.mdpi.com/2079-9292/14/11/2145/pdf',
        ],
        'ris': [
            'TY  - JOUR',
            'AU  - Chen, Lun-Chi',
            'AU  - Weng, Hsin-Tzu',
            'AU  - Pardeshi, Mayuresh Sunil',
            'AU  - Chen, Chien-Ming',
            'AU  - Sheu, Ruey-Kai',
            'AU  - Pai, Kai-Chih',
            'TI  - Evaluation of Prompt Engineering on the Performance of a Large Language Model in Document Information Extraction',
            'JO  - Electronics',
            'T2  - Electronics',
            'VL  - 14',
            'IS  - 11',
            'SP  - 2145',
            'PY  - 2025',
            'DO  - 10.3390/electronics14112145',
            'UR  - https://doi.org/10.3390/electronics14112145',
            'ER  - ',
        ],
    },
    {
        'num': 14,
        'filename': '14_Ardhana_2021_Perancangan_SI_Apotek_Qamarul_Huda_UML.pdf',
        'short': 'Ardhana (2021)',
        'doi': '10.37824/jkqh.v9i2.2021.309',
        'landing_url': 'https://jkqh.uniqhba.ac.id/index.php/kesehatan/article/view/309',
        'ris': [
            'TY  - JOUR',
            'AU  - Ardhana, Valian Yoga Pudya',
            'TI  - Perancangan Sistem Informasi Apotek Qamarul Huda Menggunakan Unified Modeling Language (UML)',
            'JO  - Jurnal Kesehatan Qamarul Huda',
            'T2  - Jurnal Kesehatan Qamarul Huda',
            'VL  - 9',
            'IS  - 2',
            'SP  - 115',
            'EP  - 119',
            'PY  - 2021',
            'DO  - 10.37824/jkqh.v9i2.2021.309',
            'UR  - https://doi.org/10.37824/jkqh.v9i2.2021.309',
            'ER  - ',
        ],
    },
    {
        'num': 15,
        'filename': '15_Wulandari_2022_Black_Box_Testing_Equivalence_Partitioning.pdf',
        'short': 'Wulandari et al. (2022)',
        'doi': '10.32493/jtsi.v5i2.17561',
        'landing_url': 'http://openjournal.unpam.ac.id/index.php/JTSI/article/view/17561',
        'ris': [
            'TY  - JOUR',
            'AU  - Wulandari, Ayu Sri',
            'AU  - Saepudin, Ahmad',
            'AU  - Kinanti, Meitasya Putri',
            'AU  - Sudesi, Ziki',
            'AU  - Saifudin, Aries',
            'AU  - Yulianti',
            'TI  - Pengujian Aplikasi Sistem Informasi Akademik Berbasis Web Menggunakan Metode Black Box Testing Equivalence Partitioning',
            'JO  - Jurnal Teknologi Sistem Informasi dan Aplikasi',
            'T2  - Jurnal Teknologi Sistem Informasi dan Aplikasi',
            'VL  - 5',
            'IS  - 2',
            'SP  - 102',
            'PY  - 2022',
            'DO  - 10.32493/jtsi.v5i2.17561',
            'UR  - https://doi.org/10.32493/jtsi.v5i2.17561',
            'ER  - ',
        ],
    },
    {
        'num': 16,
        'filename': '16_Fadhilasari_2024_Equivalence_Partitioning_Boundary_Value_Analysis.pdf',
        'short': 'Fadhilasari, Wahanani, & Akbar (2024)',
        'doi': '10.36040/jati.v8i3.9673',
        'landing_url': 'https://ejournal.itn.ac.id/index.php/jati/article/view/9673',
        'ris': [
            'TY  - JOUR',
            'AU  - Fadhilasari, Annisa',
            'AU  - Wahanani, Henni Endah',
            'AU  - Akbar, Fawwaz Ali',
            'TI  - Equivalence Partitioning dan Boundary Value Analysis dalam Black Box Testing pada Platform E-Commerce Berbasis Web di Lima Benua',
            'JO  - JATI (Jurnal Mahasiswa Teknik Informatika)',
            'T2  - JATI (Jurnal Mahasiswa Teknik Informatika)',
            'VL  - 8',
            'IS  - 3',
            'SP  - 3362',
            'EP  - 3367',
            'PY  - 2024',
            'DO  - 10.36040/jati.v8i3.9673',
            'UR  - https://doi.org/10.36040/jati.v8i3.9673',
            'ER  - ',
        ],
    },
]

UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
SSL_CTX = ssl.create_default_context()
SSL_CTX.check_hostname = False
SSL_CTX.verify_mode = ssl.CERT_NONE


def http_get(url, timeout=22, referer=None):
    headers = {
        'User-Agent': UA,
        'Accept': 'application/pdf,text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    }
    if referer:
        headers['Referer'] = referer
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as resp:
        return resp.read(), resp.geturl(), dict(resp.headers)


def query_unpaywall(doi):
    if not doi:
        return []
    url = f'https://api.unpaywall.org/v2/{urllib.parse.quote(doi)}?email=medisync-docs@pnl.ac.id'
    try:
        raw, _, _ = http_get(url, timeout=12)
        data = json.loads(raw.decode('utf-8', errors='ignore'))
        urls = []
        best = data.get('best_oa_location') or {}
        if best.get('url_for_pdf'):
            urls.append(best['url_for_pdf'])
        for loc in data.get('oa_locations') or []:
            u = loc.get('url_for_pdf')
            if u and u not in urls:
                urls.append(u)
        return urls
    except Exception:
        return []


def extract_pdf_links_from_html(html_bytes, base_url):
    text = html_bytes.decode('utf-8', errors='ignore')
    candidates = []

    # 1. meta citation_pdf_url
    for m in re.finditer(r'<meta[^>]+name=["\']citation_pdf_url["\'][^>]+content=["\']([^"\']+)["\']', text, re.I):
        candidates.append(html.unescape(m.group(1)))
    for m in re.finditer(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']citation_pdf_url["\']', text, re.I):
        candidates.append(html.unescape(m.group(1)))

    # 2. OJS /article/download/ or /article/view/<id>/<galley> or BPK /Download/
    for m in re.finditer(r'href=["\']([^"\']*(?:/article/download/|/Download/|/pdf|\.pdf)[^"\']*)["\']', text, re.I):
        u = urllib.parse.urljoin(base_url, html.unescape(m.group(1)))
        candidates.append(u)

    for m in re.finditer(r'href=["\']([^"\']*/article/view/\d+/\d+[^"\']*)["\']', text, re.I):
        view_u = urllib.parse.urljoin(base_url, html.unescape(m.group(1)))
        dl_u = view_u.replace('/article/view/', '/article/download/')
        candidates.append(dl_u)
        candidates.append(view_u)

    dedup = []
    for c in candidates:
        if c not in dedup:
            dedup.append(c)
            if '/article/view/' in c and re.search(r'/article/view/\d+/\d+', c):
                alt = c.replace('/article/view/', '/article/download/')
                if alt not in dedup:
                    dedup.insert(0, alt)
    return dedup


def download_reference_pdf(ref):
    out_file = PDF_DIR / ref['filename']
    if out_file.exists() and out_file.stat().st_size > 10000:
        head = out_file.read_bytes()[:5]
        if head == b'%PDF-':
            return True, 'BERHASIL (Cached)', str(ref['landing_url']), out_file.stat().st_size

    candidate_urls = list(ref.get('direct_candidates', []))
    candidate_urls.extend(query_unpaywall(ref.get('doi')))

    landing = ref['landing_url']
    discovered_direct = None
    landing_err = None

    # Fetch landing page to discover exact PDF links (without bypassing any CAPTCHA/Cloudflare)
    try:
        body, final_url, _ = http_get(landing, timeout=20)
        if body[:5] == b'%PDF-' and len(body) > 10000:
            out_file.write_bytes(body)
            return True, 'BERHASIL', final_url, len(body)
        extracted = extract_pdf_links_from_html(body, final_url)
        for u in extracted:
            if u not in candidate_urls:
                candidate_urls.append(u)
        if extracted:
            discovered_direct = extracted[0]
    except Exception as e:
        landing_err = str(e)

    # Try downloading each candidate PDF URL
    last_err = landing_err
    for cand in candidate_urls:
        try:
            data, final_u, _ = http_get(cand, timeout=25, referer=landing)
            idx = data.find(b'%PDF-')
            if 0 <= idx <= 1024 and len(data) - idx > 10000:
                pdf_bytes = data[idx:]
                out_file.write_bytes(pdf_bytes)
                return True, 'BERHASIL', cand, len(pdf_bytes)
            # Sometimes OJS galley view page wraps an iframe with /article/download/
            if b'<html' in data[:500].lower():
                inner = extract_pdf_links_from_html(data, final_u)
                for in_u in inner[:3]:
                    if in_u not in candidate_urls:
                        try:
                            d2, _, _ = http_get(in_u, timeout=25, referer=final_u)
                            idx2 = d2.find(b'%PDF-')
                            if 0 <= idx2 <= 1024 and len(d2) - idx2 > 10000:
                                pdf_bytes = d2[idx2:]
                                out_file.write_bytes(pdf_bytes)
                                return True, 'BERHASIL', in_u, len(pdf_bytes)
                        except Exception as e2:
                            last_err = str(e2)
        except Exception as e:
            last_err = str(e)

    manual_link = discovered_direct or (candidate_urls[0] if candidate_urls else landing)
    reason = f'PERLU UNDUH MANUAL ({last_err or "Terproteksi anti-bot / tidak mengembalikan stream PDF langsung"})'
    return False, reason, manual_link, 0


def write_ris():
    # Write with UTF-8 BOM (utf-8-sig) so Mendeley Desktop & Windows tools never misread "Rafał" as "RafaĹ‚"
    blocks = ['\n'.join(r['ris']) for r in REFERENCES]
    content = '\n\n'.join(blocks) + '\n'
    RIS_PATH.write_text(content, encoding='utf-8-sig')
    # Verify Rafał is intact and RafaĹ‚ does not exist
    raw_check = RIS_PATH.read_text(encoding='utf-8-sig')
    assert 'Wodyk, Rafał' in raw_check, 'Rafał missing in RIS!'
    assert 'RafaĹ' not in raw_check, 'Mojibake still in RIS!'
    print(f'[RIS] Saved {RIS_PATH} with UTF-8 BOM (16 ordered entries, "Wodyk, Rafał" verified).')


def main():
    write_ris()
    PDF_DIR.mkdir(parents=True, exist_ok=True)

    rows = []
    ok_count = 0
    for ref in REFERENCES:
        print(f"[{ref['num']:02d}/16] Downloading {ref['filename']} ...")
        ok, status, link, size_b = download_reference_pdf(ref)
        if ok:
            ok_count += 1
            print(f"  -> OK ({size_b // 1024} KB)")
        else:
            print(f"  -> {status} | manual: {link}")
        rows.append({
            'num': ref['num'],
            'filename': ref['filename'],
            'short': ref['short'],
            'doi': ref['doi'],
            'landing': ref['landing_url'],
            'ok': ok,
            'status': status,
            'link': link,
            'size_kb': round(size_b / 1024, 1) if size_b else 0,
        })

    md = [
        '# Status Unduh PDF Referensi MediSync (`01_` s.d. `16_`)',
        '',
        f'- **Total Referensi:** 16 dokumen (15 artikel jurnal CrossRef + 1 Permenkes RI No. 73 Tahun 2016)',
        f'- **Berhasil Diunduh Otomatis:** {ok_count} / 16 file PDF asli',
        f'- **Perlu Unduh Manual (Cloudflare / Captcha / Proteksi Server):** {16 - ok_count} / 16 dokumen',
        '',
        '## Tabel Status Unduhan',
        '',
        '| No | Nama File Target (`docs/jurnal_pdf/`) | Referensi & DOI | Status | Ukuran | Tautan Unduh / Halaman Penerbit |',
        '| :-: | :--- | :--- | :--- | :-: | :--- |',
    ]
    for r in rows:
        doi_label = f"`{r['doi']}`" if r['doi'] else 'Regulasi Kemenkes RI'
        badge = 'BERHASIL' if r['ok'] else r['status']
        sz = f"{r['size_kb']} KB" if r['ok'] else '-'
        links_cell = f"[Unduh / Buka]({r['link']})"
        if r['link'] != r['landing']:
            links_cell += f" · [Halaman Artikel]({r['landing']})"
        md.append(f"| `[{r['num']}]` | `{r['filename']}` | {r['short']}<br>{doi_label} | {badge} | {sz} | {links_cell} |")

    manual = [r for r in rows if not r['ok']]
    if manual:
        md.extend([
            '',
            '## Daftar Tautan Klik Manual (Terblokir Cloudflare / Proteksi Penerbit)',
            '',
            'Simpan file hasil klik manual ke folder `docs/jurnal_pdf/` menggunakan nama file target di bawah ini:',
            '',
        ])
        for r in manual:
            doi_url = f"https://doi.org/{r['doi']}" if r['doi'] else r['landing']
            md.append(
                f"1. **`{r['filename']}`** ({r['short']})\n"
                f"   - Tautan Unduh Langsung: {r['link']}\n"
                f"   - Halaman Penerbit / DOI: {doi_url}"
            )

    STATUS_MD.write_text('\n'.join(md) + '\n', encoding='utf-8')
    print(f'[DONE] Wrote {STATUS_MD} (OK={ok_count}/16, Manual={16 - ok_count}/16)')


if __name__ == '__main__':
    main()
