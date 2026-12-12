import React from 'react';
import { SearchIcon, CloseIcon } from '@/Components/Shared/Icons';

const FILTER_OPTIONS = [
    { value: 'ALL', label: 'Semua' },
    { value: 'CORRECTION', label: 'Koreksi' },
    { value: 'DAMAGE', label: 'Kerusakan' },
    { value: 'EXPIRED', label: 'Kedaluwarsa' },
    { value: 'LOST', label: 'Hilang' },
    { value: 'RETURN_PBF', label: 'Retur PBF' },
];

export default function StockOpnameFilterBar({
    searchQuery,
    setSearchQuery,
    selectedType,
    setSelectedType,
}) {
    return (
        <div className="bg-white dark:bg-[#1E272E] p-3.5 sm:p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 lg:max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <SearchIcon className="w-4 h-4" />
                </div>
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari obat, SKU, kode batch, petugas..."
                    className="w-full pl-10 pr-9 py-2 bg-gray-50 dark:bg-[#151E24] border border-gray-200 dark:border-gray-700/60 rounded-xl text-xs text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:border-[#48CFA4] focus:ring-1 focus:ring-[#48CFA4]"
                />
                {searchQuery && (
                    <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        title="Bersihkan Pencarian"
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                    >
                        <CloseIcon className="w-4 h-4" />
                    </button>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
                {FILTER_OPTIONS.map((opt) => (
                    <button
                        key={opt.value}
                        type="button"
                        onClick={() => setSelectedType(opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                            selectedType === opt.value
                                ? 'bg-[#48CFA4] text-white shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B]'
                                : 'bg-gray-50 dark:bg-[#151E24] text-gray-600 dark:text-gray-400 border border-gray-200/80 dark:border-gray-700/60 hover:text-gray-900 dark:hover:text-gray-200'
                        }`}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
