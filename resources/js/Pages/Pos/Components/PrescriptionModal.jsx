import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { RestoreIcon } from '@/Components/Shared/Icons';

export default function PrescriptionModal({
    isOpen,
    onClose,
    isFetchingPrescription,
    handlePullPrescription,
}) {
    const [drafts, setDrafts] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const fetchDrafts = async () => {
        setIsLoading(true);
        try {
            const response = await axios.get(route('api.prescriptions.drafts'));
            setDrafts(response.data);
        } catch {
            setDrafts([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) fetchDrafts();
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <ModalPortal onClose={onClose} zClass="z-[60]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] p-6 rounded-3xl shadow-2xl max-w-lg w-full border border-slate-200 dark:border-slate-700 flex flex-col max-h-[82vh]">
                <div className="flex justify-between items-center mb-4">
                    <div>
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-0.5">Antrean Resep</h3>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Pilih resep pasien untuk ditarik ke keranjang kasir.</p>
                    </div>
                    <button type="button" onClick={fetchDrafts} title="Muat Ulang" className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-[#151E24] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl transition-colors cursor-pointer">
                        <RestoreIcon className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-2.5">
                    {isLoading ? (
                        <div className="text-center py-8 text-xs font-bold text-slate-600 dark:text-slate-300">Memuat antrean resep...</div>
                    ) : drafts.length === 0 ? (
                        <div className="text-center py-8 text-xs font-bold text-slate-600 dark:text-slate-300 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl">Tidak ada resep tertunda saat ini.</div>
                    ) : (
                        drafts.map((draft) => (
                            <div key={draft.id} className="flex justify-between items-center gap-3 p-3.5 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-[#48CFA4] transition-colors bg-slate-50 dark:bg-[#151E24]">
                                <div className="min-w-0">
                                    <div className="font-bold text-sm text-slate-900 dark:text-white truncate">{draft.patient_name}</div>
                                    <div className="text-xs text-slate-600 dark:text-slate-300 truncate">Dokter: {draft.doctor_name}</div>
                                    <div className="text-[11px] text-[#246A55] dark:text-[#67E2B4] font-mono tabular-nums font-bold mt-0.5">{draft.prescription_number}</div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handlePullPrescription(draft.prescription_number)}
                                    disabled={isFetchingPrescription}
                                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#48CFA4] text-white hover:bg-[#3bb890] dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                >
                                    Tarik Resep
                                </button>
                            </div>
                        ))
                    )}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <button type="button" onClick={onClose} className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-[#151E24] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs transition-colors cursor-pointer">
                        Tutup
                    </button>
                </div>
            </div>
        </ModalPortal>
    );
}
