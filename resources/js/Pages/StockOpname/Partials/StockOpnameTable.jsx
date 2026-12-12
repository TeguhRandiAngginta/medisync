import React from 'react';
import { EyeIcon, RestoreIcon, TrashIcon } from '@/Components/Shared/Icons';

const TYPE_STYLES = {
    DAMAGE: { cls: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400', label: 'Kerusakan' },
    EXPIRED: { cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', label: 'Kedaluwarsa' },
    LOST: { cls: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', label: 'Hilang' },
    RETURN_PBF: { cls: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400', label: 'Retur PBF' },
    CORRECTION: { cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', label: 'Koreksi' },
};

export function TypeBadge({ type }) {
    const t = TYPE_STYLES[type] || TYPE_STYLES.CORRECTION;
    return <span className={`inline-block whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-bold ${t.cls}`}>{t.label}</span>;
}

export function DiffBadge({ diff }) {
    if (diff > 0) return <span className="inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-mono tabular-nums font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">+{diff}</span>;
    if (diff < 0) return <span className="inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-mono tabular-nums font-bold bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-200 dark:border-rose-800">{diff}</span>;
    return <span className="inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-mono tabular-nums font-bold bg-gray-50 text-gray-500 dark:bg-gray-800/40 dark:text-gray-400 border border-gray-200 dark:border-gray-700">0</span>;
}

export default function StockOpnameTable({
    items,
    trashed,
    hasFilter,
    selectedIds,
    onSelectAll,
    onSelectOne,
    onDetail,
    onDelete,
    onRestore,
    onForceDelete,
}) {
    const allChecked = items.length > 0 && selectedIds.length === items.length;

    return (
        <div className="overflow-x-auto bg-white dark:bg-[#1E272E] rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <table className="w-full text-sm text-left">
                <thead className="text-[11px] text-gray-500 dark:text-gray-300 uppercase bg-gray-50 dark:bg-[#151E24] border-b border-gray-100 dark:border-gray-800 tracking-wider">
                    <tr>
                        <th className="px-4 py-3.5 w-10 text-center">
                            <input type="checkbox" onChange={onSelectAll} checked={allChecked} className="rounded border-gray-300 text-[#48CFA4] focus:ring-[#48CFA4] dark:bg-gray-800 dark:border-gray-700 cursor-pointer" />
                        </th>
                        <th className="px-5 py-3.5 font-bold whitespace-nowrap">Tanggal</th>
                        <th className="px-5 py-3.5 font-bold">Nama Obat &amp; SKU</th>
                        <th className="px-5 py-3.5 font-bold whitespace-nowrap">Nomor Batch</th>
                        <th className="px-5 py-3.5 font-bold text-center whitespace-nowrap">Tipe</th>
                        <th className="px-5 py-3.5 font-bold text-right whitespace-nowrap">Sistem</th>
                        <th className="px-5 py-3.5 font-bold text-right whitespace-nowrap">Fisik</th>
                        <th className="px-5 py-3.5 font-bold text-right whitespace-nowrap">Selisih</th>
                        <th className="px-5 py-3.5 font-bold whitespace-nowrap">Petugas</th>
                        <th className="px-5 py-3.5 font-bold">Catatan</th>
                        {trashed && <th className="px-5 py-3.5 font-bold text-center whitespace-nowrap">Dihapus</th>}
                        <th className="px-5 py-3.5 font-bold text-center whitespace-nowrap">Aksi</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {items.length === 0 ? (
                        <tr>
                            <td colSpan={trashed ? 12 : 11} className="px-6 py-16 text-center text-gray-400 dark:text-gray-500 font-medium">
                                {trashed ? 'Keranjang sampah stock opname kosong.' : (hasFilter ? 'Tidak ada data yang cocok dengan filter.' : 'Belum ada catatan stock opname.')}
                            </td>
                        </tr>
                    ) : items.map((item) => (
                        <tr key={item.id} className={`hover:bg-gray-50 dark:hover:bg-[#151E24] transition-colors ${selectedIds.includes(item.id) ? 'bg-emerald-50/50 dark:bg-emerald-900/10' : ''}`}>
                            <td className="px-4 py-4 text-center">
                                <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => onSelectOne(item.id)} className="rounded border-gray-300 text-[#48CFA4] focus:ring-[#48CFA4] dark:bg-gray-800 dark:border-gray-700 cursor-pointer" />
                            </td>
                            <td className="px-5 py-4 font-mono tabular-nums text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {new Date(item.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="px-5 py-4 min-w-[190px]">
                                <div className="font-bold text-gray-800 dark:text-gray-100">{item.medicine?.name || '-'}</div>
                                <div className="text-xs text-gray-400 font-mono whitespace-nowrap mt-0.5">{item.medicine?.sku}</div>
                            </td>
                            <td className="px-5 py-4 font-mono tabular-nums font-bold text-[#48CFA4] whitespace-nowrap">{item.product_batch?.batch_number || '-'}</td>
                            <td className="px-5 py-4 text-center whitespace-nowrap"><TypeBadge type={item.type} /></td>
                            <td className="px-5 py-4 text-right font-mono tabular-nums text-gray-700 dark:text-gray-200 whitespace-nowrap">{item.system_stock}</td>
                            <td className="px-5 py-4 text-right font-mono tabular-nums font-bold text-gray-800 dark:text-gray-100 whitespace-nowrap">{item.actual_stock}</td>
                            <td className="px-5 py-4 text-right whitespace-nowrap"><DiffBadge diff={item.difference} /></td>
                            <td className="px-5 py-4 text-xs text-gray-700 dark:text-gray-300 font-medium whitespace-nowrap">{item.user?.name || '-'}</td>
                            <td className="px-5 py-4 text-xs text-gray-500 dark:text-gray-400 max-w-[200px] truncate" title={item.notes || ''}>{item.notes || '-'}</td>
                            {trashed && (
                                <td className="px-5 py-4 text-center text-xs text-gray-400 font-mono tabular-nums whitespace-nowrap">
                                    {item.deleted_at ? new Date(item.deleted_at).toLocaleDateString('id-ID') : '-'}
                                </td>
                            )}
                            <td className="px-5 py-4 text-center whitespace-nowrap">
                                <div className="inline-flex justify-center items-center gap-1.5">
                                    <button type="button" onClick={() => onDetail(item)} title="Lihat Detail" className="w-8 h-8 inline-flex items-center justify-center bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-xl hover:bg-[#48CFA4] hover:text-white transition-colors cursor-pointer">
                                        <EyeIcon className="w-4 h-4" />
                                    </button>
                                    {trashed ? (
                                        <>
                                            <button type="button" onClick={() => onRestore(item.id)} title="Pulihkan Catatan" className="w-8 h-8 inline-flex items-center justify-center bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 rounded-xl hover:bg-blue-500 hover:text-white transition-colors cursor-pointer">
                                                <RestoreIcon className="w-4 h-4" />
                                            </button>
                                            <button type="button" onClick={() => onForceDelete(item)} title="Hapus Permanen" className="w-8 h-8 inline-flex items-center justify-center bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 rounded-xl hover:bg-rose-500 hover:text-white transition-colors cursor-pointer">
                                                <TrashIcon className="w-4 h-4" />
                                            </button>
                                        </>
                                    ) : (
                                        <button type="button" onClick={() => onDelete(item)} title="Pindah ke Trash" className="w-8 h-8 inline-flex items-center justify-center bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 rounded-xl hover:bg-rose-500 hover:text-white transition-colors cursor-pointer">
                                            <TrashIcon className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
