import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import { Head, router } from '@inertiajs/react';
import { CloseIcon } from '@/Components/Shared/Icons';
import PurchaseHeaderCardPartial from './Partials/PurchaseHeaderCardPartial';
import PurchaseItemsTablePartial from './Partials/PurchaseItemsTablePartial';
import QuickAddSupplierModal from './Partials/QuickAddSupplierModal';
import QuickAddMedicineModal from './Partials/QuickAddMedicineModal';
import InvoicePreviewModal from './Partials/InvoicePreviewModal';
import usePurchaseCreateForm from './Partials/usePurchaseCreateForm';
import usePurchaseQuickAdd from './Partials/usePurchaseQuickAdd';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

export default function Create({ suppliers = [], medicines = [], supplierTypes = [], categories = [], racks = [] }) {
    const p = usePurchaseCreateForm({ initialSuppliers: suppliers, initialMedicines: medicines });
    const q = usePurchaseQuickAdd({
        supplierTypes, categories, data: p.form.data, setData: p.form.setData,
        setSupplierList: p.setSupplierList, setMedicineList: p.setMedicineList,
        unregisteredSupplier: p.unregisteredSupplier, setUnregisteredSupplier: p.setUnregisteredSupplier,
        setHeaderConfidences: p.setHeaderConfidences, setAlertInfo: p.setAlertInfo,
    });
    const [confirmAction, setConfirmAction] = useState(null);

    const handleFormSubmit = (e) => {
        e.preventDefault();
        setConfirmAction({ type: 'submit' });
    };

    const runConfirmedAction = () => {
        if (!confirmAction) return;
        if (confirmAction.type === 'removeRow') {
            p.removeItem(confirmAction.index);
            setConfirmAction(null);
        } else if (confirmAction.type === 'cancel') {
            setConfirmAction(null);
            router.visit(route('purchases.index'));
        } else if (confirmAction.type === 'submit') {
            setConfirmAction(null);
            p.executeSubmit();
        }
    };

    const dialogConfig = confirmAction?.type === 'removeRow'
        ? { variant: 'danger', title: 'Hapus Baris Obat?', confirmText: 'Hapus Baris', message: `Baris obat #${confirmAction.index + 1} akan dihapus dari rincian faktur.` }
        : confirmAction?.type === 'cancel'
            ? { variant: 'danger', title: 'Batalkan Pencatatan Faktur?', confirmText: 'Batalkan', message: 'Seluruh isian formulir faktur pembelian yang belum disimpan akan hilang.' }
            : { variant: 'primary', title: 'Simpan Faktur Pembelian?', confirmText: 'Simpan BPB', message: <>Simpan faktur <b>{p.form.data.invoice_number || '-'}</b> dengan <b>{p.form.data.items.length}</b> item senilai <b>{formatRupiah(p.form.data.total_amount)}</b>?</> };

    return (
        <AuthenticatedLayout header="Catat Pembelian & Barang Masuk">
            <Head title="Faktur Masuk" />

            <div className="max-w-7xl mx-auto pb-12 space-y-6">
                {p.alertInfo.show && (
                    <div className={`p-3.5 rounded-2xl text-xs font-bold flex justify-between items-center border ${
                        p.alertInfo.type === 'error'
                            ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                    }`}>
                        <span>{p.alertInfo.message}</span>
                        <button type="button" onClick={() => p.setAlertInfo({ ...p.alertInfo, show: false })} className="p-1 cursor-pointer">
                            <CloseIcon className="w-4 h-4" />
                        </button>
                    </div>
                )}

                <form onSubmit={handleFormSubmit} className="space-y-6">
                    <PurchaseHeaderCardPartial
                        data={p.form.data} errors={p.form.errors} supplierList={p.supplierList}
                        isScanning={p.isScanning} scanElapsed={p.scanElapsed} onCancelScan={p.cancelScan}
                        previewUrl={p.previewUrl} extractionMeta={p.extractionMeta}
                        headerConfidences={p.headerConfidences} lowConfidenceCount={p.lowConfidenceCount}
                        selectedModel={p.selectedModel} onModelChange={p.setSelectedModel}
                        onHeaderFieldChange={p.handleHeaderFieldChange} onFileSelected={p.handleFileSelected}
                        onScanAI={p.handleScanAI} onRescanAI={p.handleRescanAI}
                        onOpenPreview={() => p.setIsPreviewModalOpen(true)}
                        unregisteredSupplier={p.unregisteredSupplier} setUnregisteredSupplier={p.setUnregisteredSupplier}
                        onOpenQuickAddSupplierModal={q.openSupplierModal}
                    />

                    <PurchaseItemsTablePartial
                        data={p.form.data} setData={p.form.setData} errors={p.form.errors} medicineList={p.medicineList}
                        onAddItem={p.addItem} onRequestRemoveItem={(index) => setConfirmAction({ type: 'removeRow', index })}
                        onRequestCancel={() => setConfirmAction({ type: 'cancel' })}
                        onItemChange={p.handleItemChange} onOpenQuickAddMedicineModal={q.openMedicineModal}
                        onGenerateAutoNotes={p.handleGenerateAutoNotes} formatRupiah={formatRupiah} processing={p.form.processing}
                    />
                </form>
            </div>

            <QuickAddSupplierModal isOpen={q.isSupplierModalOpen} onClose={() => q.setIsSupplierModalOpen(false)} form={q.supplierForm} setForm={q.setSupplierForm} supplierTypes={supplierTypes} onSubmit={q.saveSupplier} isSaving={q.isSavingSupplier} />
            <QuickAddMedicineModal isOpen={q.isMedicineModalOpen} onClose={() => q.setIsMedicineModalOpen(false)} form={q.medicineForm} setForm={q.setMedicineForm} categories={categories} supplierList={p.supplierList} racks={racks} onSubmit={q.saveMedicine} isSaving={q.isSavingMedicine} />
            <InvoicePreviewModal isOpen={p.isPreviewModalOpen} onClose={() => p.setIsPreviewModalOpen(false)} previewUrl={p.previewUrl} />

            <ConfirmModal
                isOpen={!!confirmAction}
                onClose={() => setConfirmAction(null)}
                onConfirm={runConfirmedAction}
                isProcessing={p.form.processing}
                variant={dialogConfig.variant}
                title={dialogConfig.title}
                confirmText={dialogConfig.confirmText}
                message={dialogConfig.message}
            />
        </AuthenticatedLayout>
    );
}
