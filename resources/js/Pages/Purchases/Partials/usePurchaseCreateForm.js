import { useState, useEffect, useRef } from 'react';
import { useForm } from '@inertiajs/react';
import axios from 'axios';
import { extractDocumentViaAi, verifyDocumentExtraction, isLowConfidence } from '@/Services/aiExtractionClient';
import {
    generateReceiptNo, createEmptyPurchaseRow, mapExtractedInvoiceItems,
    findSimilarSupplier, buildVerifiedPurchasePayload, formatPurchaseAutoNotes,
} from './purchaseAiMapper';

export default function usePurchaseCreateForm({ initialSuppliers = [], initialMedicines = [] }) {
    const [supplierList, setSupplierList] = useState(initialSuppliers);
    const [medicineList, setMedicineList] = useState(initialMedicines);
    const [isScanning, setIsScanning] = useState(false);
    const [scanElapsed, setScanElapsed] = useState(0);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
    const [alertInfo, setAlertInfo] = useState({ show: false, message: '', type: 'success' });
    const [unregisteredSupplier, setUnregisteredSupplier] = useState(null);
    const [extractionMeta, setExtractionMeta] = useState(null);
    const [headerConfidences, setHeaderConfidences] = useState({});
    const [selectedModel, setSelectedModel] = useState('qwen2.5vl:3b');
    const abortRef = useRef(null);

    const form = useForm({
        internal_receipt_number: generateReceiptNo(),
        invoice_number: '',
        supplier_id: '',
        purchase_date: new Date().toISOString().split('T')[0],
        notes: '',
        total_amount: 0,
        attachment: null,
        items: [createEmptyPurchaseRow()],
    });

    useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

    useEffect(() => {
        if (!isScanning) { setScanElapsed(0); return undefined; }
        const t = setInterval(() => setScanElapsed((s) => s + 1), 1000);
        return () => clearInterval(t);
    }, [isScanning]);

    const handleHeaderFieldChange = (key, value) => {
        form.setData(key, value);
        setHeaderConfidences((prev) => ({ ...prev, [key]: 1.0 }));
    };

    const handleFileSelected = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        form.setData('attachment', file);
        setPreviewUrl(URL.createObjectURL(file));
        setUnregisteredSupplier(null);
    };

    const cancelScan = () => {
        abortRef.current?.abort();
        abortRef.current = null;
        setIsScanning(false);
    };

    const runScan = async (forceRefresh = false) => {
        if (!form.data.attachment) {
            return setAlertInfo({ show: true, message: 'Unggah foto faktur PBF terlebih dahulu.', type: 'error' });
        }
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setIsScanning(true);
        setAlertInfo((a) => ({ ...a, show: false }));
        try {
            const res = await extractDocumentViaAi('purchase_invoice', form.data.attachment, {
                forceRefresh,
                model: selectedModel,
                signal: controller.signal,
            });
            setExtractionMeta({
                extraction_id: res.extraction_id,
                model_name: res.model_name,
                processing_time_ms: res.processing_time_ms,
                confidence_score: res.confidence_score,
                from_cache: Boolean(res.from_cache),
            });
            setHeaderConfidences(res.field_confidences || {});

            const matchedSupplierId = res.matched_supplier?.id || '';
            setUnregisteredSupplier(!matchedSupplierId && res.supplier_name
                ? { name: res.supplier_name, address: '', similarSupplier: findSimilarSupplier(res.supplier_name, supplierList) }
                : null);

            const mappedItems = mapExtractedInvoiceItems(res.items || []);
            const finalItems = mappedItems.length > 0 ? mappedItems : form.data.items;
            form.setData((prev) => ({
                ...prev,
                supplier_id: matchedSupplierId || prev.supplier_id,
                invoice_number: res.invoice_number || prev.invoice_number,
                purchase_date: res.purchase_date || prev.purchase_date,
                notes: res.notes || prev.notes,
                items: finalItems,
                total_amount: finalItems.reduce((sum, r) => sum + r.subtotal, 0),
            }));
        } catch (err) {
            if (axios.isCancel?.(err) || err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
            setAlertInfo({ show: true, message: err.response?.data?.message || err.message || 'Gagal memproses foto faktur.', type: 'error' });
        } finally {
            setIsScanning(false);
        }
    };

    const addItem = () => form.setData('items', [...form.data.items, createEmptyPurchaseRow()]);

    const removeItem = (idx) => {
        const next = form.data.items.filter((_, i) => i !== idx);
        form.setData({ ...form.data, items: next, total_amount: next.reduce((s, r) => s + r.subtotal, 0) });
    };

    const handleItemChange = (idx, field, value) => {
        const next = [...form.data.items];
        const row = { ...next[idx], [field]: value, field_confidences: { ...(next[idx].field_confidences || {}), [field]: 1.0 } };
        if (field === 'medicine_id') {
            const med = medicineList.find((m) => String(m.id) === String(value));
            if (med) { row.uom = med.base_unit || row.uom; row.conversion_factor = ''; }
        }
        row.subtotal = (parseFloat(row.quantity) || 0) * (parseFloat(row.purchase_price) || 0);
        next[idx] = row;
        form.setData({ ...form.data, items: next, total_amount: next.reduce((s, r) => s + r.subtotal, 0) });
    };

    const handleGenerateAutoNotes = () => {
        form.setData('notes', formatPurchaseAutoNotes(form.data, supplierList, medicineList, unregisteredSupplier?.name));
    };

    const lowConfidenceCount = Object.values(headerConfidences).filter(isLowConfidence).length
        + form.data.items.reduce((acc, r) => acc + Object.values(r.field_confidences || {}).filter(isLowConfidence).length, 0);

    const executeSubmit = () => {
        if (extractionMeta?.extraction_id) {
            verifyDocumentExtraction(extractionMeta.extraction_id, buildVerifiedPurchasePayload(form.data, supplierList, medicineList));
        }
        form.post(route('purchases.store'), { forceFormData: true });
    };

    return {
        form, supplierList, setSupplierList, medicineList, setMedicineList, isScanning, scanElapsed, cancelScan, previewUrl,
        isPreviewModalOpen, setIsPreviewModalOpen, alertInfo, setAlertInfo, unregisteredSupplier, setUnregisteredSupplier,
        extractionMeta, headerConfidences, setHeaderConfidences, lowConfidenceCount, selectedModel, setSelectedModel,
        handleHeaderFieldChange, handleFileSelected, handleScanAI: () => runScan(false), handleRescanAI: () => runScan(true),
        addItem, removeItem, handleItemChange, handleGenerateAutoNotes, executeSubmit,
    };
}
