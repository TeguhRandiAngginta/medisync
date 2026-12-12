export function cleanAiString(val) {
    if (val === null || val === undefined) return '';
    const trimmed = String(val).trim();
    if (!trimmed || /^(null|undefined|none|n\/a|na|-)$/i.test(trimmed)) return '';
    return trimmed;
}

export function resolvePrescriptionCatalogItems(items = []) {
    return items.map((it) => {
        const med = it.selected_alternative || it.matched_medicine;
        const stock = it.selected_alternative ? it.selected_alternative.sellable_stock : it.sellable_stock;
        const cleanSigna = cleanAiString(it.signa);
        return med ? { med, stock, qty: it.requested_qty, signa: cleanSigna || '3 x 1 Sesudah Makan' } : null;
    }).filter(Boolean);
}

export function buildPosReadyItems(resolvedItems = []) {
    return resolvedItems.filter((r) => r.stock > 0).map((r) => ({
        medicine_id: r.med.id,
        name: r.med.name,
        sku: r.med.sku,
        base_unit: r.med.base_unit,
        price: Number(r.med.selling_price || 0),
        quantity: Math.min(r.qty, r.stock),
        max_stock: r.stock,
        signa: r.signa,
    }));
}

export function buildPrescriptionVerifyPayload(header, items = []) {
    return {
        patient_name: cleanAiString(header.patient_name),
        doctor_name: cleanAiString(header.doctor_name),
        prescription_date: cleanAiString(header.prescription_date),
        items: items.map((it) => ({
            medicine_name: (it.selected_alternative || it.matched_medicine)?.name || cleanAiString(it.extracted_name),
            quantity: it.requested_qty,
            signa: cleanAiString(it.signa),
        })),
    };
}
