import React, { useEffect, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import Pagination from '@/Components/Pagination';
import { Head, Link, usePage, router } from '@inertiajs/react';
import { ClockIcon, PlusIcon, TrashIcon } from '@/Components/Shared/Icons';
import PurchaseIndexTable from './Partials/PurchaseIndexTable';
import { PurchaseDetailModal, PurchasePrintModal } from './Partials/PurchaseIndexModals';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

export default function Index({ purchases: purchasesPage, trashed = false, trashedCount = 0 }) {
    const purchases = purchasesPage?.data ?? [];
    const { errors } = usePage().props;
    const [selectedIds, setSelectedIds] = useState([]);
    const [detailPurchase, setDetailPurchase] = useState(null);
    const [printPurchase, setPrintPurchase] = useState(null);
    const [confirmTarget, setConfirmTarget] = useState(null);
    const [authErrorOpen, setAuthErrorOpen] = useState(false);

    useEffect(() => { setSelectedIds([]); }, [purchasesPage?.current_page, trashed]);
    useEffect(() => { if (errors?.authorization || errors?.error) setAuthErrorOpen(true); }, [errors]);

    const switchTab = (toTrash) => {
        setSelectedIds([]);
        router.get(route('purchases.index'), toTrash ? { trashed: true } : {}, { preserveScroll: true, replace: true });
    };

    const runConfirm = () => {
        if (!confirmTarget) return;
        if (confirmTarget.bulk) {
            router.post(route('purchases.bulk-destroy'), { ids: selectedIds }, {
                onFinish: () => { setConfirmTarget(null); setSelectedIds([]); },
            });
        } else {
            router.delete(route('purchases.destroy', confirmTarget.item.id), {
                onFinish: () => setConfirmTarget(null),
            });
        }
    };

    return (
        <AuthenticatedLayout header="Pembelian & Barang Masuk">
            <Head title="Data Pembelian" />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                <div>
                    <h3 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-gray-100">Riwayat Faktur Pembelian</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Kelola faktur masuk PBF dan pantau masa kedaluwarsa batch obat.</p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {selectedIds.length > 0 && (
                        <button type="button" onClick={() => setConfirmTarget({ bulk: true })} className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs cursor-pointer">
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

                    <Link href={route('batches.index')} title="Monitoring Batch & ED" className="w-10 h-10 bg-white dark:bg-[#151E24] text-gray-700 dark:text-gray-200 hover:border-[#48CFA4] rounded-xl border border-gray-200 dark:border-gray-700 inline-flex items-center justify-center shadow-sm">
                        <ClockIcon className="w-5 h-5" />
                    </Link>

                    {!trashed && (
                        <Link href={route('purchases.create')} title="Catat Faktur Baru" className="w-10 h-10 bg-[#48CFA4] text-white hover:bg-[#3bb890] dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B] rounded-xl inline-flex items-center justify-center shadow-sm">
                            <PlusIcon className="w-5 h-5" />
                        </Link>
                    )}
                </div>
            </div>

            <PurchaseIndexTable
                purchases={purchases}
                selectedIds={selectedIds}
                onSelectAll={(e) => setSelectedIds(e.target.checked ? purchases.map((p) => p.id) : [])}
                onSelectOne={(id) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))}
                onDetail={setDetailPurchase}
                onPrint={setPrintPurchase}
                onDelete={(item) => setConfirmTarget({ bulk: false, item })}
                formatRupiah={formatRupiah}
            />

            <Pagination links={purchasesPage?.links} meta={purchasesPage} />

            <PurchaseDetailModal purchase={detailPurchase} onClose={() => setDetailPurchase(null)} formatRupiah={formatRupiah} />
            <PurchasePrintModal purchase={printPurchase} onClose={() => setPrintPurchase(null)} />

            <ConfirmModal
                isOpen={!!confirmTarget}
                onClose={() => setConfirmTarget(null)}
                onConfirm={runConfirm}
                title={confirmTarget?.bulk ? `Hapus ${selectedIds.length} Faktur Terpilih?` : 'Hapus Faktur Pembelian?'}
                confirmText="Hapus"
                message={confirmTarget?.bulk
                    ? 'Semua faktur terpilih akan dipindahkan ke trash dan stok terkait dikurangi.'
                    : <>Faktur <b>{confirmTarget?.item?.invoice_number}</b> akan dipindahkan ke trash dan stok terkait dikurangi.</>}
            />

            <ConfirmModal
                isOpen={authErrorOpen}
                onClose={() => setAuthErrorOpen(false)}
                onConfirm={() => setAuthErrorOpen(false)}
                title="Akses Ditolak (403)"
                confirmText="Mengerti"
                cancelText="Tutup"
                message={errors?.authorization || errors?.error || 'Hanya Superadmin yang memiliki hak akses untuk menghapus faktur pembelian.'}
            />
        </AuthenticatedLayout>
    );
}
