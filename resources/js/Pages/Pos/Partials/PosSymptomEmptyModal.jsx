import React from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { SearchIcon, CloseIcon, LightbulbIcon } from '@/Components/Shared/Icons';

export default function PosSymptomEmptyModal({ info, onClose }) {
    if (!info) return null;

    const alternatives = Array.isArray(info.alternatives) ? info.alternatives : [];
    const keywords = Array.isArray(info.keywords) ? info.keywords : [];

    return (
        <ModalPortal onClose={onClose} zClass="z-[70]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-lg w-full p-6 relative max-h-[90vh] flex flex-col">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup"
                    className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                    <CloseIcon className="w-4 h-4" />
                </button>

                <div className="text-center mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto mb-3">
                        <SearchIcon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">
                        {info.isError ? 'Pencarian Gejala Gagal' : 'Obat Layak Jual Tidak Ditemukan'}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {info.message}
                    </p>
                </div>

                <div className="overflow-y-auto custom-scrollbar space-y-3 mb-5 flex-1">
                    {alternatives.length > 0 && (
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700/80 space-y-2.5 text-left">
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                                <LightbulbIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                <span>Saran Alternatif untuk Pasien (Kosong di Katalog)</span>
                            </div>
                            <ul className="space-y-2">
                                {alternatives.map((alt, idx) => (
                                    <li key={`${alt.name}-${idx}`} className="p-2.5 rounded-xl bg-white dark:bg-[#1E272E] border border-slate-200/80 dark:border-slate-700/70">
                                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                                            <span className="text-xs font-bold text-slate-900 dark:text-white">{alt.name}</span>
                                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                                                {alt.active_ingredient}
                                            </span>
                                        </div>
                                        {alt.note && (
                                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                                                {alt.note}
                                            </p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {keywords.length > 0 && alternatives.length === 0 && (
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700/80 text-left">
                            <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                                Zat aktif / kata kunci terkait:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                                {keywords.map((kw, i) => (
                                    <span key={`${kw}-${i}`} className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                                        {kw}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#48CFA4] hover:bg-[#3bb890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] transition-colors cursor-pointer shrink-0"
                >
                    Kembali ke Katalog
                </button>
            </div>
        </ModalPortal>
    );
}
