export function generateReceiptNo() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const hms = `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    return `RCV-${ymd}-${hms}-${Math.floor(100 + Math.random() * 900)}`;
}

export function createEmptyPurchaseRow() {
    return {
        medicine_id: '', raw_name: '', batch_number: '', expired_date: '',
        quantity: 1, uom: 'Tablet', conversion_factor: '', purchase_price: 0, subtotal: 0, field_confidences: {}, candidates: [],
    };
}

const cleanStr = (v) => {
    if (v === null || v === undefined) return '';
    const s = String(v).trim();
    return /^(null|undefined|none|n\/a|na|-)$/i.test(s) ? '' : s;
};

export function mapExtractedInvoiceItems(rawItems = []) {
    return rawItems.map((it) => {
        const qty = Math.max(1, parseInt(it.quantity, 10) || 1);
        const price = Math.max(0, parseFloat(it.purchase_price) || 0);
        return {
            medicine_id: it.medicine_id || '',
            raw_name: cleanStr(it.extracted_name),
            batch_number: cleanStr(it.batch_number),
            expired_date: cleanStr(it.expired_date),
            quantity: qty,
            uom: cleanStr(it.uom) || 'Box',
            conversion_factor: '',
            purchase_price: price,
            subtotal: qty * price,
            field_confidences: it.field_confidences || {},
            candidates: it.candidates || [],
        };
    });
}

export function findSimilarSupplier(supplierName, supplierList = []) {
    if (!supplierName) return null;
    const norm = (s) => s.toLowerCase().replace(/\b(pt|cv|tbk)\b\.?/g, '').replace(/[^a-z0-9]/g, '');
    const target = norm(supplierName);
    if (!target) return null;
    return supplierList.find((s) => norm(s.name).includes(target) || target.includes(norm(s.name))) || null;
}

export function buildVerifiedPurchasePayload(data, supplierList = [], medicineList = []) {
    const supName = supplierList.find((s) => String(s.id) === String(data.supplier_id))?.name || '';
    return {
        invoice_number: data.invoice_number,
        supplier_name: supName,
        purchase_date: data.purchase_date,
        items: data.items.map((it) => ({
            medicine_name: medicineList.find((m) => String(m.id) === String(it.medicine_id))?.name || it.raw_name,
            quantity: it.quantity,
            purchase_price: it.purchase_price,
            batch_number: it.batch_number,
            expired_date: it.expired_date,
        })),
    };
}

export function formatPurchaseAutoNotes(data, supplierList = [], medicineList = [], fallbackSupplier = '') {
    const sup = supplierList.find((s) => String(s.id) === String(data.supplier_id))?.name || fallbackSupplier || 'PBF';
    const lines = data.items.filter((i) => i.medicine_id || i.raw_name).map((it, i) => {
        const name = medicineList.find((m) => String(m.id) === String(it.medicine_id))?.name || it.raw_name;
        return `${i + 1}. ${name} - ${it.quantity} ${it.uom} (Batch: ${it.batch_number || '-'}, ED: ${it.expired_date || '-'})`;
    });
    return `Penerimaan faktur ${data.invoice_number || '-'} dari ${sup}:\n${lines.join('\n')}`;
}
