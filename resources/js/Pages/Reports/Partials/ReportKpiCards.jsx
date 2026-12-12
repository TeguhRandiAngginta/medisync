import React from 'react';

export default function ReportKpiCards({ summary = {}, formatRupiah }) {
    const totalSales = Number(summary.total_sales || 0);
    const totalHpp = Number(summary.total_hpp || 0);
    const profit = Number(summary.profit || 0);
    const isNegativeProfit = profit < 0;
    const rawMargin = totalSales > 0 ? (profit / totalSales) * 100 : 0;
    const marginFormatted = `${rawMargin.toFixed(1).replace('.', ',')}%`;

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Omzet (Pendapatan)</p>
                <h4 className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
                    {formatRupiah(totalSales)}
                </h4>
            </div>

            <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Total HPP (Modal)</p>
                <h4 className="text-xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-2">
                    {formatRupiah(totalHpp)}
                </h4>
            </div>

            <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-emerald-400/60 dark:border-emerald-500/40 border-l-4 border-l-[#48CFA4] shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Laba Bersih</p>
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-mono tabular-nums font-bold border whitespace-nowrap ${
                        isNegativeProfit
                            ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                    }`}>
                        Margin {marginFormatted}
                    </span>
                </div>
                <h4 className={`text-xl font-extrabold font-mono tabular-nums mt-2 ${
                    isNegativeProfit ? 'text-rose-600 dark:text-rose-400' : 'text-[#246A55] dark:text-[#67E2B4]'
                }`}>
                    {formatRupiah(profit)}
                </h4>
            </div>

            <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Total Transaksi</p>
                <h4 className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
                    {summary.total_transactions || 0} <span className="text-xs font-sans font-semibold text-slate-600 dark:text-slate-300">struk</span>
                </h4>
            </div>

            <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Stok Menipis</p>
                <h4 className="text-xl font-extrabold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-2">
                    {summary.low_stock || 0} <span className="text-xs font-sans font-semibold text-slate-600 dark:text-slate-300">item</span>
                </h4>
            </div>
        </div>
    );
}
