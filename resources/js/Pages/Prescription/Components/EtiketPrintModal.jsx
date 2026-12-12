import { useState } from 'react';

const IFRAME_ID = 'etiket-print-iframe';

const STYLE = `
    @page { size: 50mm 30mm; margin: 0; }
    body { font-family: Arial, sans-serif; margin: 0; padding: 0; background: #fff; color: #000; }
    .etiket-page { width: 50mm; height: 30mm; padding: 2mm 3mm; box-sizing: border-box; page-break-after: always; position: relative; overflow: hidden; }
    .header { text-align: center; font-size: 8px; font-weight: bold; border-bottom: 1px solid #000; padding-bottom: 1px; margin-bottom: 2px; }
    .patient { font-size: 9px; margin-bottom: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .date { font-size: 7px; text-align: right; position: absolute; top: 2mm; right: 3mm; }
    .medicine-name { font-size: 10px; font-weight: bold; text-align: center; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .signa-box { border: 1.5px solid #000; border-radius: 3px; padding: 2px; text-align: center; height: 11mm; display: flex; flex-direction: column; justify-content: center; }
    .signa-title { font-size: 7px; font-weight: bold; margin-bottom: 1px; }
    .signa-text { font-size: 11px; font-weight: 900; }
`;

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function buildPages(resep) {
    return resep.items.map((i) => `
        <div class="etiket-page">
            <div class="header">APOTEK MEDISYNC</div>
            <div class="patient">Pasien: <b>${esc(resep.patient_name)}</b></div>
            <div class="date">${esc(resep.prescription_date)}</div>
            <div class="medicine-name">${esc(i.medicine?.name || 'Obat')}</div>
            <div class="signa-box"><div class="signa-title">Aturan Pakai:</div><div class="signa-text">${esc(i.signa)}</div></div>
        </div>`).join('');
}

export default function EtiketPrintModal({ resep, onClose }) {
    const [busy, setBusy] = useState(false);
    if (!resep) return null;

    const print = () => {
        setBusy(true);
        let frame = document.getElementById(IFRAME_ID);
        if (!frame) {
            frame = document.createElement('iframe');
            frame.id = IFRAME_ID;
            Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: 'none' });
            document.body.appendChild(frame);
        }
        const doc = frame.contentWindow.document;
        doc.open();
        doc.write(`<html><head><style>${STYLE}</style></head><body>${buildPages(resep)}</body></html>`);
        doc.close();
        setTimeout(() => {
            frame.contentWindow.focus();
            frame.contentWindow.print();
            setBusy(false);
            onClose();
        }, 300);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="bg-white dark:bg-[#1E272E] p-6 rounded-2xl shadow-2xl max-w-sm w-full mx-4 text-gray-900 dark:text-gray-100 text-center">
                <h3 className="text-lg font-bold mb-1">Cetak Label Etiket</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
                    Akan mencetak <b>{resep.items.length} stiker</b> berukuran 50x30mm untuk pasien <b>{resep.patient_name}</b>.
                </p>
                <div className="flex gap-2">
                    <button onClick={onClose} className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-[#151E24] dark:hover:bg-gray-800 font-bold rounded-xl text-gray-800 dark:text-gray-200 cursor-pointer transition-colors">Batal</button>
                    <button onClick={print} disabled={busy} className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 font-bold rounded-xl text-white shadow-md cursor-pointer transition-colors disabled:opacity-50">Mulai Cetak Stiker</button>
                </div>
            </div>
        </div>
    );
}
