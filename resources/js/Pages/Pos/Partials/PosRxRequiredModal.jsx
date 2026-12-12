import React from 'react';
import { router } from '@inertiajs/react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { AlertTriangleIcon, DocumentIcon, CloseIcon } from '@/Components/Shared/Icons';

export default function PosRxRequiredModal({ medicine, onClose, onOpenPrescriptionQueue }) {
    if (!medicine) return null;

    const handleGoCreatePrescription = () => {
        onClose();
        router.visit(route('prescriptions.create'));
    };

    const handlePullPrescription = () => {
        onClose();
        onOpenPrescriptionQueue?.();
    };

    return (
        <ModalPortal onClose={onClose} zClass="z-[70]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full p-6 relative">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup"
                    className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                    <CloseIcon className="w-4 h-4" />
                </button>

                <div className="flex flex-col items-center text-center">
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-300 flex items-center justify-center mb-3.5">
                        <AlertTriangleIcon className="w-7 h-7" />
                    </div>

                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 mb-2">
                        Obat Keras / Wajib Resep
                    </span>

                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1.5">
                        Memerlukan Resep Dokter
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
                        Obat <strong className="text-slate-900 dark:text-white">{medicine.name}</strong> tidak dapat ditambahkan bebas ke keranjang kasir. Catat resep dokter terlebih dahulu atau tarik resep yang sudah terdaftar.
                    </p>
                </div>

                <div className="space-y-2">
                    <button
                        type="button"
                        onClick={handleGoCreatePrescription}
                        className="w-full py-2.5 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30 dark:border dark:border-amber-500/40 shadow-sm transition-colors cursor-pointer"
                    >
                        <DocumentIcon className="w-4 h-4" />
                        <span>Catat Resep Masuk</span>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={handlePullPrescription}
                            className="py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-[#151E24] dark:hover:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                        >
                            Tarik Resep
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="py-2.5 px-3 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-600 dark:bg-transparent dark:hover:bg-slate-800/60 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                        >
                            Batal
                        </button>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
