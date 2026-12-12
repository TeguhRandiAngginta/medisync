import React from 'react';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

export default function PosProductCardPartial({ med, onSelect }) {
    const out = (med.stock || 0) <= 0;

    return (
        <button
            type="button"
            onClick={() => onSelect(med)}
            disabled={out}
            className={`flex flex-col justify-between p-3.5 text-left border rounded-xl transition-all group ${
                out
                    ? 'bg-slate-50 dark:bg-[#151E24]/50 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed'
                    : 'bg-white dark:bg-[#151E24] border-slate-200 dark:border-slate-700 hover:border-[#48CFA4] dark:hover:border-[#48CFA4] cursor-pointer'
            }`}
        >
            <div>
                <span className={`font-bold text-sm line-clamp-2 block mb-1 ${out ? 'text-slate-500' : 'text-slate-900 dark:text-slate-100 group-hover:text-[#246A55] dark:group-hover:text-[#67E2B4]'}`}>
                    {med.name}
                </span>
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    <span className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">{med.sku}</span>
                    {Boolean(med.requires_prescription) && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 whitespace-nowrap">
                            Wajib Resep
                        </span>
                    )}
                </div>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center w-full gap-1">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(med.selling_price)}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md font-mono tabular-nums whitespace-nowrap ${
                    out
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                }`}>
                    {out ? 'Habis' : `${med.stock} ${med.base_unit || 'Pcs'}`}
                </span>
            </div>
        </button>
    );
}
