import React from 'react';
import { EyeIcon, PrintIcon, TrashIcon } from '@/Components/Shared/Icons';

const STATUS_STYLES = {
    completed: { cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', label: 'Selesai' },
    draft: { cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', label: 'Draft' },
    cancelled: { cls: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400', label: 'Batal' },
};

const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export default function PurchaseIndexTable({
    purchases = [],
    selectedIds = [],
    onSelectAll,
    onSelectOne,
    onDetail,
    onPrint,
    onDelete,
    formatRupiah,
}) {
    const allChecked = purchases.length > 0 && selectedIds.length === purchases.length;

    return (
        <div className="overflow-x-auto bg-white dark:bg-[#1E272E] rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <table className="w-full text-sm text-left">
                <thead className="text-[11px] text-gray-500 dark:text-gray-300 uppercase bg-gray-50 dark:bg-[#151E24] border-b border-gray-100 dark:border-gray-800 tracking-wider">
                    <tr>
                        <th className="px-4 py-3.5 w-10 text-center">
                            <input type="checkbox" onChange={onSelectAll} checked={allChecked} className="rounded border-gray-300 text-[#48CFA4] focus:ring-[#48CFA4] dark:bg-gray-800 dark:border-gray-700 cursor-pointer" />
                        </th>
                        <th className="px-5 py-3.5 font-bold whitespace-nowrap">No. Faktur PBF</th>
                        <th className="px-5 py-3.5 font-bold whitespace-nowrap">Tanggal</th>
                        <th className="px-5 py-3.5 font-bold">Supplier</th>
                        <th className="px-5 py-3.5 font-bold text-right whitespace-nowrap">Total Nilai</th>
                        <th className="px-5 py-3.5 font-bold text-center whitespace-nowrap">Status</th>
                        <th className="px-5 py-3.5 font-bold text-center whitespace-nowrap">Aksi</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {purchases.length === 0 ? (
                        <tr><td colSpan="7" className="px-6 py-16 text-center text-gray-400">Belum ada data faktur pembelian.</td></tr>
                    ) : purchases.map((purchase) => {
                        const st = STATUS_STYLES[purchase.status] || STATUS_STYLES.completed;
                        return (
                            <tr key={purchase.id} className="hover:bg-gray-50 dark:hover:bg-[#151E24] transition-colors">
                                <td className="px-4 py-4 text-center">
                                    <input type="checkbox" checked={selectedIds.includes(purchase.id)} onChange={() => onSelectOne(purchase.id)} className="rounded border-gray-300 text-[#48CFA4] focus:ring-[#48CFA4] dark:bg-gray-800 dark:border-gray-700 cursor-pointer" />
                                </td>
                                <td className="px-5 py-4 whitespace-nowrap">
                                    <div className="font-mono tabular-nums font-bold text-[#48CFA4]">{purchase.invoice_number}</div>
                                    <span className="block text-[10px] text-gray-400 font-mono tabular-nums">{purchase.internal_receipt_number}</span>
                                </td>
                                <td className="px-5 py-4 font-mono tabular-nums text-xs text-gray-700 dark:text-gray-200 whitespace-nowrap">
                                    {formatDate(purchase.purchase_date)}
                                </td>
                                <td className="px-5 py-4 font-bold text-gray-800 dark:text-gray-200 min-w-[160px]">{purchase.supplier?.name || '-'}</td>
                                <td className="px-5 py-4 text-right font-mono tabular-nums font-bold text-gray-700 dark:text-gray-200 whitespace-nowrap">
                                    {formatRupiah(purchase.total_amount)}
                                </td>
                                <td className="px-5 py-4 text-center whitespace-nowrap">
                                    <span className={`inline-block whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-bold ${st.cls}`}>{st.label}</span>
                                </td>
                                <td className="px-5 py-4 text-center whitespace-nowrap">
                                    <div className="inline-flex items-center justify-center gap-1.5">
                                        <button type="button" onClick={() => onDetail(purchase)} title="Lihat Detail Item" className="w-8 h-8 inline-flex items-center justify-center bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-xl hover:bg-[#48CFA4] hover:text-white transition-colors cursor-pointer">
                                            <EyeIcon className="w-4 h-4" />
                                        </button>
                                        <button type="button" onClick={() => onPrint(purchase)} title="Cetak BPB" className="w-8 h-8 inline-flex items-center justify-center bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 rounded-xl hover:bg-blue-500 hover:text-white transition-colors cursor-pointer">
                                            <PrintIcon className="w-4 h-4" />
                                        </button>
                                        <button type="button" onClick={() => onDelete(purchase)} title="Pindah ke Trash" className="w-8 h-8 inline-flex items-center justify-center bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 rounded-xl hover:bg-rose-500 hover:text-white transition-colors cursor-pointer">
                                            <TrashIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
