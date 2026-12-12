import { useMemo, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeftIcon } from '@/Components/Shared/Icons';
import BatchRow from './Components/BatchRow';

const HEADERS = [
    { label: 'Nama Obat & SKU', cls: '' },
    { label: 'Nomor Batch', cls: 'whitespace-nowrap' },
    { label: 'Supplier / PBF', cls: '' },
    { label: 'Sisa Stok', cls: 'text-right whitespace-nowrap' },
    { label: 'Kedaluwarsa (ED)', cls: 'whitespace-nowrap' },
    { label: 'Status FEFO', cls: 'text-center whitespace-nowrap' },
    { label: 'Aksi', cls: 'text-center whitespace-nowrap' },
];

const FILTERS = [
    { key: 'ALL', label: 'Semua' },
    { key: 'BLOCKED', label: 'Blokir' },
    { key: 'WARNING', label: 'Warning' },
    { key: 'AMAN', label: 'Aman' },
];

export default function Batches({ batches = [], minSellableDays }) {
    const { flash } = usePage().props;
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [target, setTarget] = useState(null);
    const [processing, setProcessing] = useState(false);

    const counts = useMemo(() => ({
        ALL: batches.length,
        BLOCKED: batches.filter((b) => ['BLOCKED', 'EXPIRED'].includes(b.fefo_status)).length,
        WARNING: batches.filter((b) => b.fefo_status === 'WARNING').length,
        AMAN: batches.filter((b) => b.fefo_status === 'AMAN').length,
    }), [batches]);

    const filteredBatches = useMemo(() => {
        if (statusFilter === 'ALL') return batches;
        if (statusFilter === 'BLOCKED') return batches.filter((b) => ['BLOCKED', 'EXPIRED'].includes(b.fefo_status));
        return batches.filter((b) => b.fefo_status === statusFilter);
    }, [batches, statusFilter]);

    const confirm = () => {
        setProcessing(true);
        router.post(route('batches.quarantine', target.id), {}, {
            preserveScroll: true,
            onFinish: () => { setProcessing(false); setTarget(null); },
        });
    };

    return (
        <AuthenticatedLayout header="Monitoring Batch & Kedaluwarsa">
            <Head title="Monitoring FEFO" />

            {flash?.error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
                    {flash.error}
                </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                <div>
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">Daftar Stok Batch Aktif</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        Sisa umur &le; {minSellableDays} hari otomatis diblokir di kasir. 31-90 hari: Warning, &gt; 90 hari: Aman.
                    </p>
                </div>
                <Link
                    href={route('purchases.index')}
                    className="w-fit px-4 py-2.5 bg-white dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#48CFA4] rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors shadow-sm whitespace-nowrap"
                >
                    <ArrowLeftIcon className="w-4 h-4" />
                    <span>Faktur Pembelian</span>
                </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-4">
                {FILTERS.map((f) => {
                    const active = statusFilter === f.key;
                    return (
                        <button
                            key={f.key}
                            type="button"
                            onClick={() => setStatusFilter(f.key)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer border ${
                                active
                                    ? 'bg-[#48CFA4] text-white border-[#48CFA4] shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:border-[#48CFA4]/60'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#48CFA4] dark:bg-[#151E24] dark:text-slate-200 dark:border-slate-700'
                            }`}
                        >
                            <span>{f.label}</span>
                            <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                                active ? 'bg-white/25 text-white dark:bg-black/25 dark:text-[#67E2B4]' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}>
                                {counts[f.key]}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="overflow-x-auto bg-white dark:bg-[#1E272E] rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-sm text-left">
                    <thead className="text-[11px] text-slate-600 dark:text-slate-300 uppercase bg-slate-50 dark:bg-[#151E24] border-b border-slate-200/80 dark:border-slate-800 tracking-wider">
                        <tr>
                            {HEADERS.map((h) => (
                                <th key={h.label} className={`px-5 py-3.5 font-bold ${h.cls}`}>{h.label}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredBatches.length === 0 ? (
                            <tr>
                                <td colSpan={HEADERS.length} className="px-6 py-16 text-center text-slate-600 dark:text-slate-300 font-semibold">
                                    {batches.length === 0 ? 'Belum ada data stok batch aktif di gudang.' : 'Tidak ada batch dengan kategori status ini.'}
                                </td>
                            </tr>
                        ) : (
                            filteredBatches.map((b) => <BatchRow key={b.id} batch={b} onQuarantine={setTarget} />)
                        )}
                    </tbody>
                </table>
            </div>

            <ConfirmModal
                isOpen={!!target}
                onClose={() => setTarget(null)}
                onConfirm={confirm}
                isProcessing={processing}
                title="Karantina Batch?"
                confirmText="Karantina"
                message={target && <>Sisa <b>{target.stock_quantity}</b> unit batch <b>{target.batch_number}</b> akan dinolkan dan dicatat ke Stock Opname (Kedaluwarsa).</>}
            />
        </AuthenticatedLayout>
    );
}
