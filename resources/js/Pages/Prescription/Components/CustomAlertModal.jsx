import React from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { AlertTriangleIcon, CheckCircleIcon } from '@/Components/Shared/Icons';

export default function CustomAlertModal({ show, message, type, onClose }) {
    if (!show) return null;

    const isError = type === 'error';

    return (
        <ModalPortal onClose={onClose} zClass="z-[100]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] p-6 rounded-3xl shadow-2xl max-w-sm w-full text-center border border-slate-200 dark:border-slate-700">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 border ${
                    isError
                        ? 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30'
                        : 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                }`}>
                    {isError ? <AlertTriangleIcon className="w-7 h-7" /> : <CheckCircleIcon className="w-7 h-7" />}
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1.5">
                    {isError ? 'Perhatian' : 'Berhasil'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mb-5 break-words max-h-40 overflow-y-auto">
                    {message}
                </p>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-[#151E24] dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                >
                    Mengerti
                </button>
            </div>
        </ModalPortal>
    );
}
