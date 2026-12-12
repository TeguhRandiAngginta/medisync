import React from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { CloseIcon } from '@/Components/Shared/Icons';
import { TypeBadge, DiffBadge } from './StockOpnameTable';

export default function StockOpnameDetailModal({ item, onClose }) {
    if (!item) return null;

    return (
        <ModalPortal onClose={onClose} zClass="z-[60]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] rounded-3xl max-w-lg w-[95vw] p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-start border-b border-gray-100 dark:border-gray-800 pb-3 gap-3">
                    <div>
                        <span className="px-2.5 py-1 bg-[#EAF5F0] dark:bg-[#253939] text-[#246A55] dark:text-[#67E2B4] rounded-lg text-[11px] font-bold">
                            Rincian Stock Opname
                        </span>
                        <h3 className="font-extrabold text-gray-800 dark:text-gray-100 text-base sm:text-lg mt-1.5 font-mono tabular-nums whitespace-nowrap">
                            Batch #{item.product_batch?.batch_number || '-'}
                        </h3>
                        <p className="text-xs text-gray-400 font-mono tabular-nums">
                            {new Date(item.created_at).toLocaleString('id-ID')}
                        </p>
                    </div>
                    <button type="button" onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl transition-colors cursor-pointer">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </div>

                <div className="space-y-3 text-xs">
                    <div className="p-4 rounded-2xl bg-gray-50/70 dark:bg-[#151E24] border border-gray-100 dark:border-gray-800 space-y-2.5">
                        <div className="flex justify-between items-center gap-3">
                            <span className="text-gray-400">Nama Obat</span>
                            <span className="font-bold text-gray-800 dark:text-gray-100 text-right">{item.medicine?.name || '-'}</span>
                        </div>
                        <div className="flex justify-between items-center gap-3">
                            <span className="text-gray-400">SKU</span>
                            <span className="font-mono tabular-nums text-gray-700 dark:text-gray-300 whitespace-nowrap">{item.medicine?.sku || '-'}</span>
                        </div>
                        <div className="flex justify-between items-center gap-3">
                            <span className="text-gray-400">Tipe Penyesuaian</span>
                            <TypeBadge type={item.type} />
                        </div>
                        <div className="flex justify-between items-center gap-3">
                            <span className="text-gray-400">Petugas</span>
                            <span className="font-semibold text-gray-700 dark:text-gray-200">{item.user?.name || '-'}</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        <div className="p-3 bg-gray-50/50 dark:bg-[#151E24] rounded-xl border border-gray-100 dark:border-gray-800 text-center">
                            <span className="text-[11px] text-gray-400 font-bold block mb-1">Sistem</span>
                            <span className="font-mono tabular-nums font-bold text-base text-gray-700 dark:text-gray-200">{item.system_stock}</span>
                        </div>
                        <div className="p-3 bg-gray-50/50 dark:bg-[#151E24] rounded-xl border border-gray-100 dark:border-gray-800 text-center">
                            <span className="text-[11px] text-gray-400 font-bold block mb-1">Fisik</span>
                            <span className="font-mono tabular-nums font-bold text-base text-gray-800 dark:text-gray-100">{item.actual_stock}</span>
                        </div>
                        <div className="p-3 bg-gray-50/50 dark:bg-[#151E24] rounded-xl border border-gray-100 dark:border-gray-800 text-center">
                            <span className="text-[11px] text-gray-400 font-bold block mb-1">Selisih</span>
                            <DiffBadge diff={item.difference} />
                        </div>
                    </div>

                    {item.notes && (
                        <div className="p-3 rounded-xl bg-gray-50/50 dark:bg-[#151E24] border border-gray-100 dark:border-gray-800">
                            <span className="text-[11px] text-gray-400 font-bold block mb-1">Catatan</span>
                            <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{item.notes}</p>
                        </div>
                    )}
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button type="button" onClick={onClose} className="px-5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                        Tutup
                    </button>
                </div>
            </div>
        </ModalPortal>
    );
}
