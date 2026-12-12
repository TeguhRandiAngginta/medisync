import React from 'react';
import { SearchIcon } from '@/Components/Shared/Icons';

const PERIODS = [
    { key: 'daily', label: 'Harian' },
    { key: 'weekly', label: 'Mingguan' },
    { key: 'monthly', label: 'Bulanan' },
    { key: 'yearly', label: 'Tahunan' },
    { key: 'all', label: 'Seluruhnya' },
];

export default function ReportFilterBar({
    activePeriod,
    activeView,
    medicinesList = [],
    selectedMedicineId,
    setSelectedMedicineId,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    onFilter,
}) {
    return (
        <div className="bg-white dark:bg-[#1E272E] p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-3.5">
            <div className="flex gap-1.5 w-full xl:w-auto overflow-x-auto custom-scrollbar pb-1 xl:pb-0">
                {PERIODS.map((item) => {
                    const active = activePeriod === item.key;
                    return (
                        <button
                            key={item.key}
                            type="button"
                            onClick={() => onFilter(item.key)}
                            className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                    ? 'bg-[#EAF5F0] text-[#246A55] border border-[#48CFA4]/40 dark:bg-[#253939] dark:text-[#67E2B4] dark:border-[#30413B]'
                                    : 'bg-slate-50 dark:bg-[#151E24] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full xl:w-auto">
                {activeView === 'ledger' && (
                    <select
                        value={selectedMedicineId}
                        onChange={(e) => setSelectedMedicineId(e.target.value)}
                        className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100 focus:ring-2 focus:ring-[#48CFA4]/30 focus:border-[#48CFA4]"
                    >
                        <option value="">Semua Obat Master</option>
                        {medicinesList.map((m) => (
                            <option key={m.id} value={m.id}>{m.sku} - {m.name}</option>
                        ))}
                    </select>
                )}

                <div className="flex items-center gap-2">
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="flex-1 sm:flex-none px-3 py-2 text-xs font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100 focus:ring-2 focus:ring-[#48CFA4]/30 focus:border-[#48CFA4]"
                    />
                    <span className="text-slate-600 dark:text-slate-300 text-xs font-semibold shrink-0">s/d</span>
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="flex-1 sm:flex-none px-3 py-2 text-xs font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100 focus:ring-2 focus:ring-[#48CFA4]/30 focus:border-[#48CFA4]"
                    />
                </div>

                <button
                    type="button"
                    onClick={() => onFilter('custom')}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] shadow-sm transition-colors cursor-pointer"
                >
                    <SearchIcon className="w-3.5 h-3.5" />
                    <span>Cari</span>
                </button>
            </div>
        </div>
    );
}
