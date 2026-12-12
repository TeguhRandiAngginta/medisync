import axios from 'axios';

export const LOW_CONFIDENCE_THRESHOLD = 0.85;

export const VISION_MODEL_OPTIONS = [
    { value: 'qwen2.5vl:3b', label: 'qwen2.5vl:3b - Cepat' },
    { value: 'qwen2.5vl:7b', label: 'qwen2.5vl:7b - Akurat' },
];

const POS_DRAFT_KEY = 'medisync_ai_pos_draft_v1';
const RX_DRAFT_KEY = 'medisync_ai_rx_draft_v1';

export function isLowConfidence(score) {
    if (score === null || score === undefined || score === '') return false;
    const numeric = Number(score);
    return !Number.isNaN(numeric) && numeric < LOW_CONFIDENCE_THRESHOLD;
}

export function formatConfidencePct(score) {
    if (score === null || score === undefined || Number.isNaN(Number(score))) return '0%';
    return `${Math.round(Number(score) * 100)}%`;
}

export async function extractDocumentViaAi(mode, file, { forceRefresh = false, model = null, signal } = {}) {
    const formData = new FormData();
    formData.append('mode', mode);
    formData.append('document_image', file);
    if (forceRefresh) formData.append('force_refresh', '1');
    if (model) formData.append('model', model);

    const response = await axios.post(route('api.ai.extract'), formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        signal,
    });

    if (!response.data?.success) {
        throw new Error(response.data?.message || 'Ekstraksi dokumen AI gagal diproses.');
    }

    return response.data.data;
}

export async function verifyDocumentExtraction(extractionId, finalVerifiedJson) {
    if (!extractionId) return null;
    try {
        const response = await axios.post(route('api.ai.verify', extractionId), {
            final_verified_json: finalVerifiedJson,
        });
        return response.data?.data ?? null;
    } catch {
        return null;
    }
}

export function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
        if (!file) return resolve(null);
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.readAsDataURL(file);
    });
}

export function dataUrlToFile(dataUrl, filename = 'resep-ai.jpg') {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.includes(',')) return null;
    try {
        const [meta, base64] = dataUrl.split(',');
        const mime = meta.match(/:(.*?);/)?.[1] || 'image/jpeg';
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        return new File([bytes], filename, { type: mime });
    } catch {
        return null;
    }
}

export function saveAiPosDraft(items) {
    sessionStorage.setItem(POS_DRAFT_KEY, JSON.stringify({ items, ts: Date.now() }));
}

export function consumeAiPosDraft() {
    const raw = sessionStorage.getItem(POS_DRAFT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(POS_DRAFT_KEY);
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

export function saveAiPrescriptionDraft(payload) {
    try {
        sessionStorage.setItem(RX_DRAFT_KEY, JSON.stringify({ ...payload, ts: Date.now() }));
    } catch {
        const { fileDataUrl, ...withoutImage } = payload;
        sessionStorage.setItem(RX_DRAFT_KEY, JSON.stringify({ ...withoutImage, ts: Date.now() }));
    }
}

export function consumeAiPrescriptionDraft() {
    const raw = sessionStorage.getItem(RX_DRAFT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(RX_DRAFT_KEY);
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}
