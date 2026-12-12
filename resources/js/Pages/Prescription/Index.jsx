import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import Pagination from '@/Components/Pagination';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { PlusIcon, RestoreIcon, TrashIcon, ScanIcon } from '@/Components/Shared/Icons';
import PrescriptionTabs from './Components/PrescriptionTabs';
import PrescriptionTable from './Components/PrescriptionTable';
import EtiketPrintModal from './Components/EtiketPrintModal';
import PrescriptionAiCheckModal from './Partials/PrescriptionAiCheckModal';
import usePrescriptionActions from './usePrescriptionActions';

const SUBTITLE = {
    active: (d) => `Resep dengan tanggal dalam ${d} hari terakhir. Resep lebih lama otomatis masuk Arsip Resep.`,
    archive: (_, y) => `Arsip resep (retensi ${y} tahun). Data tidak pernah dihapus permanen dan tetap bisa dicetak salinannya.`,
    trash: () => 'Resep yang dipindahkan ke trash. Pulihkan bila diperlukan; penghapusan permanen tidak tersedia.',
};

const CONFIRMS = {
    delete: (c) => ({ title: 'Pindah ke Tong Sampah?', text: 'Pindahkan', message: <>Resep <b>{c.target?.prescription_number}</b> untuk pasien <b>{c.target?.patient_name}</b> akan dipindahkan ke tong sampah.</> }),
    bulkDelete: () => ({ title: 'Hapus Resep Terpilih?', text: 'Ya, Hapus Semua', message: 'Semua resep yang dicentang akan dipindahkan ke tong sampah.' }),
    bulkRestore: () => ({ title: 'Pulihkan Resep Terpilih?', text: 'Ya, Pulihkan Semua', message: 'Semua resep yang dicentang akan dipulihkan ke daftar.' }),
};

const BULK_BTN = 'flex items-center gap-2 px-4 py-2.5 text-white rounded-xl transition-all font-bold text-xs tracking-wide cursor-pointer shadow-md';

export default function Index({ prescriptions: page = { data: [] }, view = 'active', counts = {}, activeDays = 90, retentionYears = 5 }) {
    const rows = page?.data ?? [];
    const [etiket, setEtiket] = useState(null);
    const [isAiCheckOpen, setIsAiCheckOpen] = useState(false);
    const a = usePrescriptionActions(view);
    const dialog = a.confirm ? CONFIRMS[a.confirm.type](a.confirm) : null;

    return (
        <AuthenticatedLayout header="Manajemen Resep Masuk">
            <Head title="Resep Masuk" />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                <div>
                    <h3 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-gray-100">
                        {{ active: 'Riwayat Resep Masuk', archive: 'Arsip Resep', trash: 'Keranjang Sampah Resep' }[view]}
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">{SUBTITLE[view](activeDays, retentionYears)}</p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {a.selectedIds.length > 0 && view === 'trash' && (
                        <button onClick={() => a.setConfirm({ type: 'bulkRestore' })} className={`${BULK_BTN} bg-blue-600 hover:bg-blue-700 shadow-blue-600/20`}>
                            <RestoreIcon /><span>Pulihkan ({a.selectedIds.length})</span>
                        </button>
                    )}
                    {a.selectedIds.length > 0 && view !== 'trash' && (
                        <button onClick={() => a.setConfirm({ type: 'bulkDelete' })} className={`${BULK_BTN} bg-rose-600 hover:bg-rose-700 shadow-rose-600/20`}>
                            <TrashIcon /><span>Hapus ({a.selectedIds.length})</span>
                        </button>
                    )}
                    <PrescriptionTabs view={view} counts={counts} activeDays={activeDays} onChange={a.switchView} />
                    {view === 'active' && (
                        <>
                            <button
                                type="button"
                                onClick={() => setIsAiCheckOpen(true)}
                                className="px-4 py-2.5 bg-[#48CFA4] text-white hover:bg-[#3bb890] rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] whitespace-nowrap cursor-pointer"
                            >
                                <ScanIcon className="w-4 h-4" />
                                <span>Scan Resep</span>
                            </button>
                            <Link
                                href={route('prescriptions.create')}
                                title="Input Resep Manual"
                                aria-label="Input Resep Manual"
                                className="w-10 h-10 bg-white hover:bg-[#EAF5F0] text-gray-700 hover:text-[#246A55] border border-gray-300 hover:border-[#48CFA4] dark:bg-[#151E24] dark:hover:bg-[#253939] dark:text-gray-100 dark:hover:text-[#67E2B4] dark:border-gray-600 dark:hover:border-[#48CFA4] rounded-xl transition-colors shadow-sm inline-flex items-center justify-center shrink-0 cursor-pointer"
                            >
                                <PlusIcon className="w-5 h-5" />
                            </Link>
                        </>
                    )}
                </div>
            </div>

            <PrescriptionTable
                prescriptions={rows}
                view={view}
                retentionYears={retentionYears}
                selectedIds={a.selectedIds}
                onSelectAll={a.toggleAll(rows)}
                onSelect={a.toggleOne}
                onEtiket={setEtiket}
                onDelete={(resep) => a.setConfirm({ type: 'delete', target: resep })}
                onRestore={a.restore}
            />

            <Pagination links={page?.links} meta={page} />

            <ConfirmModal isOpen={!!dialog} onClose={a.close} onConfirm={a.runConfirm} title={dialog?.title} message={dialog?.message} confirmText={dialog?.text} />
            <EtiketPrintModal resep={etiket} onClose={() => setEtiket(null)} />
            <PrescriptionAiCheckModal isOpen={isAiCheckOpen} onClose={() => setIsAiCheckOpen(false)} />
        </AuthenticatedLayout>
    );
}
