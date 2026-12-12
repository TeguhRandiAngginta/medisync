import React from 'react';
import { SwapIcon } from '@/Components/Shared/Icons';

const formatRp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

export default function PrescriptionAlternativesStrip({ alternatives = [], selectedAltId, onSelect }) {
    if (!alternatives.length) return null;

    return (
        <tr className="block lg:table-row bg-amber-50/40 dark:bg-[#182229] border-l-4 border-l-[#48CFA4] rounded-b-xl lg:rounded-none mb-3 lg:mb-0">
            <td colSpan={6} className="block lg:table-cell px-4 py-2.5">
                <p className="text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                    <SwapIcon className="w-3.5 h-3.5 text-[#48CFA4] shrink-0" />
                    <span>Alternatif zat aktif ({alternatives[0]?.generic_name || 'Setara'}):</span>
                </p>
                <div className="flex flex-wrap gap-2">
                    {alternatives.map((alt) => {
                        const isChosen = selectedAltId === alt.medicine_id;
                        return (
                            <button
                                key={alt.medicine_id}
                                type="button"
                                onClick={() => onSelect(alt)}
                                className={`px-3 py-1.5 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-2.5 ${
                                    isChosen
                                        ? 'bg-[#EAF5F0] border-[#48CFA4] text-[#246A55] dark:bg-[#253939] dark:text-[#67E2B4]'
                                        : 'bg-white dark:bg-[#1E272E] border-gray-200 dark:border-gray-700 hover:border-[#48CFA4] text-gray-700 dark:text-gray-200'
                                }`}
                            >
                                <div>
                                    <span className="text-xs font-bold block">{alt.name}</span>
                                    <span className="text-[10px] font-mono tabular-nums text-gray-500 dark:text-gray-400">
                                        Stok {alt.sellable_stock} {alt.base_unit} &bull; {formatRp(alt.selling_price)}
                                    </span>
                                </div>
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#48CFA4] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B]">
                                    {isChosen ? 'Dipakai' : 'Pakai'}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </td>
        </tr>
    );
}
