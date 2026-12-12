import React from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { CloseIcon } from '@/Components/Shared/Icons';

export default function InvoicePreviewModal({ isOpen, onClose, previewUrl }) {
    if (!isOpen) return null;

    return (
        <ModalPortal onClose={onClose} zClass="z-[70]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] p-6 rounded-3xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Pratinjau Foto Faktur PBF</h3>
                    <button type="button" onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white cursor-pointer">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </div>
                <div className="flex justify-center items-center bg-slate-50 dark:bg-[#151E24] rounded-2xl p-4 max-h-[65vh] overflow-auto">
                    {previewUrl && <img src={previewUrl} alt="Foto Faktur PBF" className="max-h-[56vh] object-contain rounded-xl" />}
                </div>
                <div className="mt-5 flex justify-end">
                    <button type="button" onClick={onClose} className="px-5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer">
                        Tutup Pratinjau
                    </button>
                </div>
            </div>
        </ModalPortal>
    );
}
