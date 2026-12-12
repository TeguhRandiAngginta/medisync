import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeftIcon, SaveIcon, ScanIcon, RestoreIcon, DocumentIcon } from '@/Components/Shared/Icons';
import PrescriptionItemManager from '@/Pages/Prescription/Components/PrescriptionItemManager';
import CustomAlertModal from '@/Pages/Prescription/Components/CustomAlertModal';
import PrescriptionPatientCardPartial from './Partials/PrescriptionPatientCardPartial';
import PrescriptionAiCheckModal from './Partials/PrescriptionAiCheckModal';
import usePrescriptionCreateForm from './Partials/usePrescriptionCreateForm';

export default function Create({ medicines = [] }) {
    const [isAiCheckOpen, setIsAiCheckOpen] = useState(false);
    const s = usePrescriptionCreateForm(medicines);
    const { data, setData, processing } = s.form;

    return (
        <AuthenticatedLayout header="Catat Resep Masuk">
            <Head title="Input Resep Baru" />

            <div className="max-w-5xl mx-auto space-y-6 relative">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">Formulir Resep Dokter</h2>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Isi rincian resep secara manual atau pindai foto resep.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsAiCheckOpen(true)}
                            className="px-4 py-2.5 bg-[#48CFA4] hover:bg-[#3AB890] text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] whitespace-nowrap cursor-pointer"
                        >
                            <ScanIcon className="w-4 h-4" />
                            <span>Scan Resep</span>
                        </button>
                        <Link
                            href={route('prescriptions.index')}
                            title="Kembali ke Daftar Resep"
                            aria-label="Kembali ke Daftar Resep"
                            className="w-10 h-10 bg-white dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 hover:border-[#48CFA4] text-slate-700 dark:text-slate-200 rounded-xl inline-flex items-center justify-center transition-colors shadow-sm shrink-0"
                        >
                            <ArrowLeftIcon className="w-5 h-5" />
                        </Link>
                    </div>
                </div>

                <form onSubmit={s.handleSubmit} className="space-y-6">
                    <PrescriptionPatientCardPartial
                        data={data}
                        setData={setData}
                        handleDoctorChange={s.handleDoctorChange}
                        handleImageUpload={s.handleImageUpload}
                    />

                    <PrescriptionItemManager
                        medicines={medicines}
                        data={data}
                        setData={setData}
                        unmatchedMedicines={s.unmatchedMedicines}
                        selectedMedicine={s.selectedMedicine}
                        setSelectedMedicine={s.setSelectedMedicine}
                        quantity={s.quantity}
                        setQuantity={s.setQuantity}
                        signaFreq={s.signaFreq}
                        setSignaFreq={s.setSignaFreq}
                        signaForm={s.signaForm}
                        setSignaForm={s.setSignaForm}
                        signaTime={s.signaTime}
                        setSignaTime={s.setSignaTime}
                        handleAddItem={s.handleAddItem}
                        handleRemoveItem={s.handleRemoveItem}
                    />

                    <div className="bg-white dark:bg-[#1E272E] p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Catatan Resep</h3>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={s.handleGenerateSummary}
                                    className="px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 bg-[#EAF5F0] text-[#246A55] dark:bg-[#253939] dark:text-[#67E2B4] cursor-pointer"
                                >
                                    <DocumentIcon className="w-3.5 h-3.5" />
                                    <span>Susun Ringkasan</span>
                                </button>
                                {data.notes && (
                                    <button
                                        type="button"
                                        onClick={() => setData('notes', '')}
                                        className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-bold cursor-pointer"
                                    >
                                        Kosongkan
                                    </button>
                                )}
                            </div>
                        </div>
                        <textarea
                            className="w-full bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-[#48CFA4]"
                            rows="3"
                            value={data.notes || ''}
                            onChange={(e) => setData('notes', e.target.value)}
                            placeholder="Instruksi tambahan atau klik Susun Ringkasan untuk merangkum daftar obat..."
                        />
                    </div>

                    <div className="flex justify-end">
                        <button type="submit" disabled={processing} className="px-6 py-2.5 bg-[#48CFA4] hover:bg-[#3AB890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all shadow-sm disabled:opacity-50 cursor-pointer">
                            {processing ? <RestoreIcon className="w-5 h-5 animate-spin" /> : <SaveIcon className="w-5 h-5" />}
                            <span>Simpan Resep</span>
                        </button>
                    </div>
                </form>
            </div>

            <CustomAlertModal
                show={s.customAlert.show}
                message={s.customAlert.message}
                type={s.customAlert.type}
                onClose={() => s.setCustomAlert({ ...s.customAlert, show: false })}
            />

            <PrescriptionAiCheckModal
                isOpen={isAiCheckOpen}
                onClose={() => setIsAiCheckOpen(false)}
                onApplyToPrescriptionForm={s.applyAiPayload}
            />
        </AuthenticatedLayout>
    );
}
