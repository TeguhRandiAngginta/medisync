import React, { useState, useMemo } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import Pagination from '@/Components/Pagination';
import { Head, Link, router } from '@inertiajs/react';
import { ClockIcon, PlusIcon, RestoreIcon, TrashIcon } from '@/Components/Shared/Icons';
import StockOpnameFilterBar from './Partials/StockOpnameFilterBar';
import StockOpnameTable from './Partials/StockOpnameTable';
import StockOpnameDetailModal from './Partials/StockOpnameDetailModal';

export default function StockOpnameIndex({ adjustments, trashed = false, trashedCount = 0 }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedType, setSelectedType] = useState('ALL');
    const [selectedIds, setSelectedIds] = useState([]);
    const [activeDetail, setActiveDetail] = useState(null);
    const [confirmDialog, setConfirmDialog] = useState(null);

    const rawList = adjustments?.data || [];
    const filteredAdjustments = useMemo(() => rawList.filter((item) => {
        if (selectedType !== 'ALL' && item.type !== selectedType) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return [item.medicine?.name, item.medicine?.sku, item.product_batch?.batch_number, item.user?.name, item.notes]
            .some((v) => (v || '').toLowerCase().includes(q));
    }), [rawList, searchQuery, selectedType]);

    const switchTab = (toTrash) => {
        setSelectedIds([]);
        router.get(route('stock-adjustments.index'), toTrash ? { trashed: true } : {}, { preserveScroll: true, replace: true });
    };

    const runConfirm = () => {
        if (!confirmDialog) return;
        const done = { preserveScroll: true, onFinish: () => { setConfirmDialog(null); setSelectedIds([]); } };
        if (confirmDialog.mode === 'delete') router.delete(route('stock-adjustments.destroy', confirmDialog.item.id), done);
        else if (confirmDialog.mode === 'force') router.delete(route('stock-adjustments.force-delete', confirmDialog.item.id), done);
        else if (confirmDialog.mode === 'bulkDelete') router.post(route('stock-adjustments.bulk-destroy'), { ids: selectedIds }, done);
        else if (confirmDialog.mode === 'bulkRestore') router.post(route('stock-adjustments.bulk-restore'), { ids: selectedIds }, done);
        else if (confirmDialog.mode === 'bulkForce') router.post(route('stock-adjustments.bulk-force-delete'), { ids: selectedIds }, done);
    };

    return (
        <AuthenticatedLayout header="Stock Opname & Penyesuaian">
            <Head title={trashed ? 'Trash - Stock Opname' : 'Stock Opname'} />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                <div>
                    <h3 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-gray-100">
                        {trashed ? 'Keranjang Sampah Stock Opname' : 'Riwayat Stock Opname'}
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                        {trashed ? 'Pulihkan catatan opname atau hapus secara permanen.' : 'Catatan penyesuaian fisik stok obat dan selisih batch gudang.'}
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {selectedIds.length > 0 && trashed && (
                        <>
                            <button type="button" onClick={() => setConfirmDialog({ mode: 'bulkRestore', title: `Pulihkan ${selectedIds.length} Catatan?`, text: 'Pulihkan', msg: 'Catatan terpilih akan dipulihkan ke daftar aktif.' })} className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs cursor-pointer">
                                <RestoreIcon className="w-4 h-4" /><span>Pulihkan ({selectedIds.length})</span>
                            </button>
                            <button type="button" onClick={() => setConfirmDialog({ mode: 'bulkForce', title: `Hapus Permanen ${selectedIds.length} Catatan?`, text: 'Hapus Permanen', msg: 'Tindakan ini menghapus data secara permanen dan tidak dapat dibatalkan.' })} className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs cursor-pointer">
                                <TrashIcon className="w-4 h-4" /><span>Hapus ({selectedIds.length})</span>
                            </button>
                        </>
                    )}

                    {selectedIds.length > 0 && !trashed && (
                        <button type="button" onClick={() => setConfirmDialog({ mode: 'bulkDelete', title: `Pindahkan ${selectedIds.length} Catatan ke Trash?`, text: 'Pindahkan', msg: 'Catatan terpilih akan dipindahkan ke keranjang sampah.' })} className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs cursor-pointer">
                            <TrashIcon className="w-4 h-4" /><span>Hapus ({selectedIds.length})</span>
                        </button>
                    )}

                    <div className="flex rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm">
                        <button type="button" onClick={() => switchTab(false)} className={`px-3.5 py-2.5 text-xs font-bold whitespace-nowrap cursor-pointer ${!trashed ? 'bg-[#48CFA4] text-white dark:bg-[#253939] dark:text-[#67E2B4]' : 'bg-white dark:bg-[#1E272E] text-gray-500 dark:text-gray-400'}`}>
                            Data Aktif
                        </button>
                        <button type="button" onClick={() => switchTab(true)} className={`px-3.5 py-2.5 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${trashed ? 'bg-rose-500 text-white' : 'bg-white dark:bg-[#1E272E] text-gray-500 dark:text-gray-400'}`}>
                            <TrashIcon className="w-4 h-4" /><span>Trash</span>
                            {trashedCount > 0 && <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${trashed ? 'bg-white/20 text-white' : 'bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400'}`}>{trashedCount}</span>}
                        </button>
                    </div>

                    {!trashed && (
                        <>
                            <Link href={route('batches.index')} title="Monitoring Batch & ED" className="w-10 h-10 bg-white dark:bg-[#151E24] text-gray-700 dark:text-gray-200 hover:border-[#48CFA4] rounded-xl border border-gray-200 dark:border-gray-700 inline-flex items-center justify-center shadow-sm">
                                <ClockIcon className="w-5 h-5" />
                            </Link>
                            <Link href={route('stock-adjustments.create')} title="Catat Stock Opname" className="w-10 h-10 bg-[#48CFA4] text-white hover:bg-[#3bb890] dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B] rounded-xl inline-flex items-center justify-center shadow-sm">
                                <PlusIcon className="w-5 h-5" />
                            </Link>
                        </>
                    )}
                </div>
            </div>

            <StockOpnameFilterBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} selectedType={selectedType} setSelectedType={setSelectedType} />

            <StockOpnameTable
                items={filteredAdjustments}
                trashed={trashed}
                hasFilter={Boolean(searchQuery || selectedType !== 'ALL')}
                selectedIds={selectedIds}
                onSelectAll={(e) => setSelectedIds(e.target.checked ? filteredAdjustments.map((x) => x.id) : [])}
                onSelectOne={(id) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))}
                onDetail={setActiveDetail}
                onDelete={(item) => setConfirmDialog({ mode: 'delete', item, title: 'Pindah ke Trash?', text: 'Pindahkan', msg: <>Catatan opname <b>{item.medicine?.name}</b> akan dipindahkan ke trash dan selisih stok dikembalikan.</> })}
                onRestore={(id) => router.post(route('stock-adjustments.restore', id), {}, { preserveScroll: true })}
                onForceDelete={(item) => setConfirmDialog({ mode: 'force', item, title: 'Hapus Permanen?', text: 'Hapus Permanen', msg: 'Data ini akan dihapus permanen dari database dan tidak dapat dipulihkan.' })}
            />

            <Pagination links={adjustments?.links} meta={adjustments} />

            <StockOpnameDetailModal item={activeDetail} onClose={() => setActiveDetail(null)} />
            <ConfirmModal isOpen={!!confirmDialog} onClose={() => setConfirmDialog(null)} onConfirm={runConfirm} title={confirmDialog?.title} message={confirmDialog?.msg} confirmText={confirmDialog?.text} />
        </AuthenticatedLayout>
    );
}
