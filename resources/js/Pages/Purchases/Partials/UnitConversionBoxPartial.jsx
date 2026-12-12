import React from 'react';

export default function UnitConversionBoxPartial({
    uom,
    baseUnit,
    quantity,
    conversionFactor,
    purchasePrice,
    onFactorChange,
    formatRupiah,
}) {
    if (!baseUnit || uom.toLowerCase() === baseUnit.toLowerCase()) return null;

    const factor = Number(conversionFactor) || 0;
    const totalBase = (Number(quantity) || 0) * factor;
    const hppPerBase = factor > 0 ? (Number(purchasePrice) || 0) / factor : 0;

    return (
        <div className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700/90 space-y-1.5 whitespace-normal">
            <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    Isi per {uom} *
                </label>
                <div className="inline-flex items-center gap-1.5">
                    <input
                        type="number"
                        min="1"
                        required
                        placeholder="cth: 10"
                        value={conversionFactor || ''}
                        onChange={(e) => onFactorChange(e.target.value)}
                        className="w-20 px-2 py-1 text-xs text-right font-mono tabular-nums font-bold rounded-lg bg-white dark:bg-[#1E272E] border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white focus:border-[#48CFA4] focus:ring-1 focus:ring-[#48CFA4]"
                    />
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {baseUnit}
                    </span>
                </div>
            </div>

            {factor >= 1 ? (
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pt-1 border-t border-slate-200/80 dark:border-slate-700/70 text-[10.5px] font-mono tabular-nums">
                    <span className="font-bold text-[#246A55] dark:text-[#67E2B4] whitespace-nowrap">
                        +{totalBase} {baseUnit}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatRupiah(hppPerBase)}/{baseUnit}
                    </span>
                </div>
            ) : (
                <p className="text-[10px] text-amber-700 dark:text-amber-300 font-medium">
                    Isi jumlah {baseUnit} dalam 1 {uom}
                </p>
            )}
        </div>
    );
}
