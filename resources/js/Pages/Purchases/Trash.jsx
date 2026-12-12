import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import Pagination from '@/Components/Pagination';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeftIcon, RestoreIcon, TrashIcon } from '@/Components/Shared/Icons';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

export default function Trash({ purchases: purchasesPage }) {
    const purchases = purchasesPage?.data ?? [];
    const [dialog, setDialog] = useState(null);

    const runConfirm = () => {
        if (!dialog) return;
        const done = { onFinish: () => setDialog(null) };
        if (dialog.mode === 'restore') router.post(route('purchases.restore', dialog.item.id), {}, done);
        else router.delete(route('purchases.force-delete', dialog.item.id), done);
    };

    return (
        <AuthenticatedLayout header="Pembelian & Barang Masuk">
            <Head title="Keranjang Sampah Pembelian" />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                <div>
                    <h3 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-gray-100">Keranjang Sampah Faktur</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Pulihkan faktur yang terhapus atau musnahkan secara permanen.</p>
                </div>

                <Link
                    href={route('purchases.index')}
                    className="w-fit inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#151E24] text-gray-700 dark:text-gray-200 hover:border-[#48CFA4] rounded-xl border border-gray-200 dark:border-gray-700 font-bold text-xs shadow-sm whitespace-nowrap"
                >
                    <ArrowLeftIcon className="w-4 h-4" />
                    <span>Data Aktif</span>
                </Link>
            </div>

            <div className="overflow-x-auto bg-white dark:bg-[#1E272E] rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
                <table className="w-full text-sm text-left">
                    <thead className="text-[11px] text-gray-500 dark:text-gray-300 uppercase bg-gray-50 dark:bg-[#151E24] border-b border-gray-100 dark:border-gray-800 tracking-wider">
                        <tr>
                            <th className="px-5 py-3.5 font-bold whitespace-nowrap">No. Faktur PBF</th>
                            <th className="px-5 py-3.5 font-bold whitespace-nowrap">Waktu Dihapus</th>
                            <th className="px-5 py-3.5 font-bold">Supplier</th>
                            <th className="px-5 py-3.5 font-bold text-right whitespace-nowrap">Total Nilai</th>
                            <th className="px-5 py-3.5 font-bold text-center whitespace-nowrap">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                        {purchases.length === 0 ? (
                            <tr><td colSpan="5" className="px-6 py-16 text-center text-gray-400">Keranjang sampah kosong.</td></tr>
                        ) : purchases.map((purchase) => (
                            <tr key={purchase.id} className="hover:bg-gray-50 dark:hover:bg-[#151E24] transition-colors">
                                <td className="px-5 py-4 font-mono tabular-nums font-bold text-[#48CFA4] whitespace-nowrap">{purchase.invoice_number}</td>
                                <td className="px-5 py-4 text-gray-500 dark:text-gray-400 text-xs font-mono tabular-nums whitespace-nowrap">{purchase.deleted_at}</td>
                                <td className="px-5 py-4 font-bold text-gray-800 dark:text-gray-200 min-w-[160px]">{purchase.supplier?.name || '-'}</td>
                                <td className="px-5 py-4 text-right font-mono tabular-nums font-bold text-gray-700 dark:text-gray-200 whitespace-nowrap">{formatRupiah(purchase.total_amount)}</td>
                                <td className="px-5 py-4 text-center whitespace-nowrap">
                                    <div className="inline-flex items-center justify-center gap-1.5">
                                        <button type="button" onClick={() => setDialog({ mode: 'restore', item: purchase })} title="Pulihkan Faktur" className="w-8 h-8 inline-flex items-center justify-center bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-xl hover:bg-emerald-500 hover:text-white transition-colors cursor-pointer">
                                            <RestoreIcon className="w-4 h-4" />
                                        </button>
                                        <button type="button" onClick={() => setDialog({ mode: 'force', item: purchase })} title="Hapus Permanen" className="w-8 h-8 inline-flex items-center justify-center bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 rounded-xl hover:bg-rose-500 hover:text-white transition-colors cursor-pointer">
                                            <TrashIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Pagination links={purchasesPage?.links} meta={purchasesPage} />

            <ConfirmModal
                isOpen={!!dialog}
                onClose={() => setDialog(null)}
                onConfirm={runConfirm}
                title={dialog?.mode === 'restore' ? 'Pulihkan Faktur?' : 'Hapus Permanen Faktur?'}
                confirmText={dialog?.mode === 'restore' ? 'Pulihkan' : 'Hapus Permanen'}
                message={dialog?.mode === 'restore'
                    ? <>Faktur <b>{dialog?.item?.invoice_number}</b> beserta batch stok terkait akan dipulihkan.</>
                    : <>Faktur <b>{dialog?.item?.invoice_number}</b> akan dihapus permanen dan tidak dapat dibatalkan.</>}
            />
        </AuthenticatedLayout>
    );
}
