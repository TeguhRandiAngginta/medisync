import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ArrowLeftIcon, DocumentIcon } from '@/Components/Shared/Icons';
import PrescriptionItemManager from '@/Pages/Prescription/Components/PrescriptionItemManager';
import CustomAlertModal from '@/Pages/Prescription/Components/CustomAlertModal';

export default function Edit({ prescription, medicines = [] }) {
    const { data, setData, put, processing } = useForm({
        patient_name: prescription.patient_name || '',
        doctor_name: prescription.doctor_name || '',
        prescription_date: prescription.prescription_date || '',
        notes: prescription.notes || '',
        items: (prescription.items || []).map((item) => ({
            medicine_id: item.medicine_id,
            name: item.medicine?.name || 'Obat',
            sku: item.medicine?.sku || '',
            quantity: item.quantity,
            signa: item.signa,
        })),
    });

    const [customAlert, setCustomAlert] = useState({ show: false, message: '', type: 'error' });
    const [selectedMedicine, setSelectedMedicine] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [signaFreq, setSignaFreq] = useState('3 x 1');
    const [signaForm, setSignaForm] = useState('Tablet');
    const [signaTime, setSignaTime] = useState('Sesudah Makan');

    const handleAddItem = () => {
        const medicine = medicines.find((m) => m.id === parseInt(selectedMedicine, 10));
        if (!medicine || !quantity) {
            return setCustomAlert({ show: true, message: 'Pilih obat dan isi jumlahnya terlebih dahulu.', type: 'error' });
        }
        setData('items', [...data.items, {
            medicine_id: medicine.id, name: medicine.name, sku: medicine.sku,
            quantity: parseInt(quantity, 10), signa: `${signaFreq} ${signaForm} ${signaTime}`,
        }]);
        setSelectedMedicine('');
        setQuantity(1);
    };

    const handleRemoveItem = (index) => setData('items', data.items.filter((_, i) => i !== index));

    const handleGenerateSummary = () => {
        if (data.items.length === 0) {
            return setCustomAlert({ show: true, message: 'Tambahkan minimal 1 obat terlebih dahulu untuk menyusun ringkasan.', type: 'error' });
        }
        const lines = data.items.map((it, idx) => {
            const medName = medicines.find((m) => String(m.id) === String(it.medicine_id))?.name || it.name || 'Obat';
            return `${idx + 1}. ${medName} — ${it.quantity} unit (${it.signa || '-'})`;
        });
        setData('notes', `Resep ${data.patient_name || '-'} (${data.doctor_name || '-'}, ${data.prescription_date || '-'}):\n${lines.join('\n')}`);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (data.items.length === 0) {
            return setCustomAlert({ show: true, message: 'Minimal harus ada 1 obat di dalam rincian resep.', type: 'error' });
        }
        put(route('prescriptions.update', prescription.id));
    };

    return (
        <AuthenticatedLayout header="Edit Resep Masuk">
            <Head title={`Edit Resep ${prescription.prescription_number}`} />

            <div className="max-w-5xl mx-auto space-y-6 relative">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">Edit Resep: {prescription.prescription_number}</h2>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Perbarui informasi pasien atau rincian obat resep.</p>
                    </div>
                    <Link href={route('prescriptions.index')} title="Kembali" className="w-10 h-10 bg-white dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 hover:border-[#48CFA4] text-slate-700 dark:text-slate-200 rounded-xl inline-flex items-center justify-center transition-colors shrink-0">
                        <ArrowLeftIcon className="w-5 h-5" />
                    </Link>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="bg-white dark:bg-[#1E272E] p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">Informasi Pasien &amp; Dokter</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Nama Pasien *</label>
                                <input type="text" className="w-full bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100" value={data.patient_name} onChange={(e) => setData('patient_name', e.target.value)} required />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Nama Dokter *</label>
                                <input type="text" className="w-full bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100" value={data.doctor_name} onChange={(e) => setData('doctor_name', e.target.value)} required />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Tanggal *</label>
                                <input type="date" className="w-full bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100" value={data.prescription_date} onChange={(e) => setData('prescription_date', e.target.value)} required />
                            </div>
                        </div>
                    </div>

                    <PrescriptionItemManager
                        medicines={medicines} data={data} setData={setData} unmatchedMedicines={[]}
                        selectedMedicine={selectedMedicine} setSelectedMedicine={setSelectedMedicine}
                        quantity={quantity} setQuantity={setQuantity}
                        signaFreq={signaFreq} setSignaFreq={setSignaFreq}
                        signaForm={signaForm} setSignaForm={setSignaForm}
                        signaTime={signaTime} setSignaTime={setSignaTime}
                        handleAddItem={handleAddItem} handleRemoveItem={handleRemoveItem}
                    />

                    <div className="bg-white dark:bg-[#1E272E] p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Catatan Resep</h3>
                            <div className="flex items-center gap-2">
                                <button type="button" onClick={handleGenerateSummary} className="px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 bg-[#EAF5F0] text-[#246A55] dark:bg-[#253939] dark:text-[#67E2B4] cursor-pointer">
                                    <DocumentIcon className="w-3.5 h-3.5" /><span>Susun Ringkasan</span>
                                </button>
                                {data.notes && (
                                    <button type="button" onClick={() => setData('notes', '')} className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-bold cursor-pointer">
                                        Kosongkan
                                    </button>
                                )}
                            </div>
                        </div>
                        <textarea className="w-full bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100" rows="3" value={data.notes || ''} onChange={(e) => setData('notes', e.target.value)} />
                    </div>

                    <div className="flex justify-end gap-2.5">
                        <Link href={route('prescriptions.index')} className="px-5 py-2.5 bg-white dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs flex items-center">Batal</Link>
                        <button type="submit" disabled={processing} className="px-6 py-2.5 bg-[#48CFA4] hover:bg-[#3AB890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B] rounded-xl font-bold text-xs shadow-sm disabled:opacity-50 cursor-pointer">
                            {processing ? 'Menyimpan...' : 'Perbarui Resep'}
                        </button>
                    </div>
                </form>
            </div>

            <CustomAlertModal show={customAlert.show} message={customAlert.message} type={customAlert.type} onClose={() => setCustomAlert({ ...customAlert, show: false })} />
        </AuthenticatedLayout>
    );
}
