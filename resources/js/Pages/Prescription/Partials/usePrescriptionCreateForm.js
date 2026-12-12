import { useState, useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { consumeAiPrescriptionDraft, dataUrlToFile } from '@/Services/aiExtractionClient';
import { cleanAiString } from './prescriptionAiMapper';

const formatDoctorName = (name) => {
    const clean = cleanAiString(name).replace(/^(drg?\.|dr|drs\.)\s*/i, '').trim();
    return clean ? `dr. ${clean}` : '';
};

export default function usePrescriptionCreateForm(medicines = []) {
    const form = useForm({
        patient_name: '',
        doctor_name: '',
        prescription_date: new Date().toISOString().split('T')[0],
        notes: '',
        attachment: null,
        items: [],
    });

    const [customAlert, setCustomAlert] = useState({ show: false, message: '', type: 'error' });
    const [unmatchedMedicines, setUnmatchedMedicines] = useState([]);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [selectedMedicine, setSelectedMedicine] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [signaFreq, setSignaFreq] = useState('3 x 1');
    const [signaForm, setSignaForm] = useState('Tablet');
    const [signaTime, setSignaTime] = useState('Sesudah Makan');

    const applyAiPayload = ({ patient_name, doctor_name, prescription_date, notes, items = [], unmatched = [], file = null }) => {
        if (file) {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            setPreviewUrl(URL.createObjectURL(file));
        }
        setUnmatchedMedicines(unmatched);
        const cleanPatient = cleanAiString(patient_name);
        const cleanDoctor = formatDoctorName(doctor_name);
        const cleanDate = cleanAiString(prescription_date);
        const cleanNotes = cleanAiString(notes);
        const warningNote = unmatched.length > 0 ? `[Belum Terdaftar di Stok]: ${unmatched.join(', ')}` : '';
        const combinedNotes = [cleanNotes, warningNote].filter(Boolean).join('\n');
        form.setData((prev) => ({
            ...prev,
            patient_name: cleanPatient || prev.patient_name,
            doctor_name: cleanDoctor || prev.doctor_name,
            prescription_date: cleanDate || prev.prescription_date,
            notes: combinedNotes || prev.notes,
            attachment: file || prev.attachment,
            items: items.length > 0 ? items : prev.items,
        }));
    };

    useEffect(() => {
        const draft = consumeAiPrescriptionDraft();
        if (draft) {
            const restoredFile = draft.fileDataUrl ? dataUrlToFile(draft.fileDataUrl, draft.fileName || 'resep-ai.jpg') : null;
            applyAiPayload({ ...draft, file: restoredFile });
        }
    }, []);

    useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

    const handleDoctorChange = (e) => form.setData('doctor_name', formatDoctorName(e.target.value));

    const handleImageUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        form.setData('attachment', file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const handleAddItem = () => {
        const medicine = medicines.find((m) => m.id === parseInt(selectedMedicine, 10));
        if (!medicine || !quantity) {
            return setCustomAlert({ show: true, message: 'Pilih obat dan isi jumlahnya terlebih dahulu.', type: 'error' });
        }
        form.setData('items', [...form.data.items, {
            medicine_id: medicine.id, name: medicine.name, sku: medicine.sku, stock: medicine.stock,
            quantity: parseInt(quantity, 10), signa: `${signaFreq} ${signaForm} ${signaTime}`,
        }]);
        setSelectedMedicine('');
        setQuantity(1);
    };

    const handleRemoveItem = (idx) => form.setData('items', form.data.items.filter((_, i) => i !== idx));

    const handleGenerateSummary = () => {
        if (form.data.items.length === 0) {
            return setCustomAlert({ show: true, message: 'Tambahkan minimal 1 obat terlebih dahulu untuk menyusun ringkasan resep.', type: 'error' });
        }
        const patient = form.data.patient_name || 'Pasien';
        const doctor = form.data.doctor_name || 'Dokter';
        const lines = form.data.items.map((it, idx) => {
            const medName = medicines.find((m) => String(m.id) === String(it.medicine_id))?.name || it.name || 'Obat';
            return `${idx + 1}. ${medName} — ${it.quantity} unit (${it.signa || '-'})`;
        });
        const subNote = unmatchedMedicines.length > 0 ? `\n[Substitusi]: Merk asli tidak terdaftar (${unmatchedMedicines.join(', ')}).` : '';
        form.setData('notes', `Resep ${patient} (${doctor}, ${form.data.prescription_date || '-'}):\n${lines.join('\n')}${subNote}`);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (form.data.items.length === 0) {
            return setCustomAlert({ show: true, message: 'Minimal harus ada 1 obat di dalam rincian resep.', type: 'error' });
        }
        form.post(route('prescriptions.store'), { forceFormData: true });
    };

    return {
        form, customAlert, setCustomAlert, unmatchedMedicines, previewUrl,
        selectedMedicine, setSelectedMedicine, quantity, setQuantity, signaFreq, setSignaFreq,
        signaForm, setSignaForm, signaTime, setSignaTime,
        applyAiPayload, handleDoctorChange, handleImageUpload, handleAddItem, handleRemoveItem, handleGenerateSummary, handleSubmit,
    };
}
