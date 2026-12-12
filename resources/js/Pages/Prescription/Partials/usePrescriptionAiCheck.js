import { useState, useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import axios from 'axios';
import {
    extractDocumentViaAi,
    verifyDocumentExtraction,
    fileToDataUrl,
    saveAiPosDraft,
    saveAiPrescriptionDraft,
} from '@/Services/aiExtractionClient';
import {
    cleanAiString,
    resolvePrescriptionCatalogItems,
    buildPosReadyItems,
    buildPrescriptionVerifyPayload,
} from './prescriptionAiMapper';

export default function usePrescriptionAiCheck({ onClose, onApplyToPosCart, onApplyToPrescriptionForm }) {
    const [file, setFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [isExtracting, setIsExtracting] = useState(false);
    const [elapsedSec, setElapsedSec] = useState(0);
    const [errorMsg, setErrorMsg] = useState('');
    const [extractionMeta, setExtractionMeta] = useState(null);
    const [header, setHeader] = useState({
        patient_name: '', doctor_name: '', prescription_date: new Date().toISOString().split('T')[0], notes: '',
    });
    const [headerConfidences, setHeaderConfidences] = useState({});
    const [items, setItems] = useState([]);
    const [selectedModel, setSelectedModel] = useState('qwen2.5vl:7b');
    const abortRef = useRef(null);

    useEffect(() => () => {
        abortRef.current?.abort();
        if (previewUrl) URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    useEffect(() => {
        if (!isExtracting) { setElapsedSec(0); return undefined; }
        const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
        return () => clearInterval(t);
    }, [isExtracting]);

    const handleSelectFile = (selectedFile) => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setFile(selectedFile);
        setPreviewUrl(URL.createObjectURL(selectedFile));
        setErrorMsg('');
    };

    const handleCancelExtract = () => {
        abortRef.current?.abort();
        abortRef.current = null;
        setIsExtracting(false);
    };

    const handleRunExtract = async (forceRefresh = false) => {
        if (!file) return;
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setIsExtracting(true);
        setErrorMsg('');
        try {
            const result = await extractDocumentViaAi('prescription_check', file, {
                forceRefresh: Boolean(forceRefresh), model: selectedModel, signal: controller.signal,
            });
            setExtractionMeta({
                extraction_id: result.extraction_id, model_name: result.model_name,
                processing_time_ms: result.processing_time_ms, confidence_score: result.confidence_score,
                min_sellable_days: result.min_sellable_days || 30, from_cache: Boolean(result.from_cache),
            });
            setHeader({
                patient_name: cleanAiString(result.patient_name),
                doctor_name: cleanAiString(result.doctor_name),
                prescription_date: cleanAiString(result.prescription_date) || new Date().toISOString().split('T')[0],
                notes: cleanAiString(result.notes),
            });
            setHeaderConfidences(result.field_confidences || {});
            setItems((result.items || []).map((it) => ({
                ...it,
                extracted_name: cleanAiString(it.extracted_name),
                dosage_strength: cleanAiString(it.dosage_strength),
                signa: cleanAiString(it.signa),
                selected_alternative: null,
            })));
        } catch (err) {
            if (axios.isCancel?.(err) || err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
            setErrorMsg(err.response?.data?.message || err.message || 'Gagal mengekstrak foto resep.');
        } finally {
            setIsExtracting(false);
        }
    };

    const handleHeaderChange = (key, value) => {
        setHeader((prev) => ({ ...prev, [key]: value }));
        setHeaderConfidences((prev) => ({ ...prev, [key]: 1.0 }));
    };

    const handleUpdateRow = (idx, field, value) => {
        setItems((prev) => prev.map((row, i) => (i !== idx ? row : {
            ...row, [field]: value,
            field_confidences: { ...(row.field_confidences || {}), [field === 'requested_qty' ? 'quantity' : field]: 1.0 },
        })));
    };

    const handleSelectAlternative = (idx, alt) => {
        setItems((prev) => prev.map((row, i) => (i === idx ? {
            ...row, selected_alternative: {
                id: alt.medicine_id, sku: alt.sku, name: alt.name,
                base_unit: alt.base_unit, selling_price: alt.selling_price, sellable_stock: alt.sellable_stock,
            },
        } : row)));
    };

    const handleResetAlternative = (idx) => setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, selected_alternative: null } : row)));

    const resolvedCatalogItems = resolvePrescriptionCatalogItems(items);
    const posReadyItems = buildPosReadyItems(resolvedCatalogItems);
    const estimatedTotal = posReadyItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const handleProceedPos = () => {
        if (posReadyItems.length === 0) return;
        verifyDocumentExtraction(extractionMeta?.extraction_id, buildPrescriptionVerifyPayload(header, items));
        if (onApplyToPosCart) { onApplyToPosCart(posReadyItems); onClose(); return; }
        saveAiPosDraft(posReadyItems);
        router.visit(route('pos.index'));
    };

    const handleProceedPrescription = async () => {
        verifyDocumentExtraction(extractionMeta?.extraction_id, buildPrescriptionVerifyPayload(header, items));
        const rxItems = resolvedCatalogItems.map((r) => ({
            medicine_id: r.med.id, name: r.med.name, sku: r.med.sku, stock: r.stock, quantity: r.qty, signa: r.signa,
        }));
        const unmatched = items.filter((it) => !(it.selected_alternative || it.matched_medicine)).map((it) => `${it.extracted_name} (Qty: ${it.requested_qty})`);
        if (onApplyToPrescriptionForm) { onApplyToPrescriptionForm({ ...header, items: rxItems, unmatched, file }); onClose(); return; }
        const fileDataUrl = await fileToDataUrl(file);
        saveAiPrescriptionDraft({ ...header, items: rxItems, unmatched, fileDataUrl, fileName: file?.name });
        router.visit(route('prescriptions.create'));
    };

    return {
        file, previewUrl, isExtracting, elapsedSec, errorMsg, extractionMeta, header, headerConfidences, items,
        selectedModel, setSelectedModel,
        resolvedCatalogItems, posReadyItems, estimatedTotal, handleSelectFile, handleRunExtract, handleCancelExtract,
        handleHeaderChange, handleUpdateRow, handleSelectAlternative, handleResetAlternative, handleProceedPos, handleProceedPrescription,
    };
}
