import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { CloseIcon } from '@/Components/Shared/Icons';
import CartSidebar from './Components/CartSidebar';
import PrescriptionModal from './Components/PrescriptionModal';
import SimulationModal from './Components/SimulationModal';
import ReceiptModal from './Components/ReceiptModal';
import PrescriptionAiCheckModal from '@/Pages/Prescription/Partials/PrescriptionAiCheckModal';
import PosOpenShiftCard from './Partials/PosOpenShiftCard';
import PosProductCatalogPartial from './Partials/PosProductCatalogPartial';
import PosRxRequiredModal from './Partials/PosRxRequiredModal';
import usePosSession from './Partials/usePosSession';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

const printReceiptFromDom = () => {
    const el = document.getElementById('printable-receipt');
    if (!el) return;
    const iframe = document.createElement('iframe');
    Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0px', height: '0px', border: 'none' });
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`<html><head><title>Cetak Struk</title><style>@page{size:58mm auto;margin:0}body{font-family:'Courier New',monospace;font-size:11px;width:58mm;margin:0;padding:5px;color:#000}.text-center{text-align:center}.flex{display:flex;justify-content:space-between}.font-bold{font-weight:bold}.border-b{border-bottom:1px dashed #000}.pb-3{padding-bottom:8px}.py-3{padding-top:8px;padding-bottom:8px}.mt-1{margin-top:4px}</style></head><body>${el.innerHTML}</body></html>`);
    doc.close();
    setTimeout(() => {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        setTimeout(() => document.body.contains(iframe) && document.body.removeChild(iframe), 2000);
    }, 300);
};

export default function Index({ medicines = [], activeShift }) {
    const [isAiPrescriptionOpen, setIsAiPrescriptionOpen] = useState(false);
    const pos = usePosSession(medicines);

    return (
        <AuthenticatedLayout header="Point of Sales (Kasir)">
            <Head title="Kasir - Penjualan" />

            {!activeShift ? (
                <PosOpenShiftCard />
            ) : (
                <>
                    {pos.notice && (
                        <div className="mb-3 px-4 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-between">
                            <span>{pos.notice}</span>
                            <button type="button" onClick={() => pos.setNotice('')} className="p-1 cursor-pointer">
                                <CloseIcon className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    <div className="flex flex-col lg:flex-row gap-5 h-auto lg:h-[calc(100vh-150px)]">
                        <PosProductCatalogPartial
                            searchQuery={pos.searchQuery}
                            setSearchQuery={pos.setSearchQuery}
                            filteredMedicines={pos.dbMedicines}
                            onSelectMedicine={pos.handleSelectMedicine}
                            onOpenPrescriptionQueue={() => pos.setIsPrescriptionModalOpen(true)}
                            onOpenAiPrescriptionCheck={() => setIsAiPrescriptionOpen(true)}
                        />

                        <CartSidebar
                            cart={pos.cart}
                            removeFromCart={pos.removeFromCart}
                            updateQuantity={pos.updateQuantity}
                            subtotal={pos.subtotal}
                            payments={pos.payments}
                            setPayments={pos.setPayments}
                            totalPaid={pos.totalPaid}
                            changeAmount={pos.changeAmount}
                            handleProceedCheckout={pos.handleProceedCheckout}
                            isProcessing={pos.isProcessing}
                            formatRupiah={formatRupiah}
                        />
                    </div>

                    <PrescriptionModal
                        isOpen={pos.isPrescriptionModalOpen}
                        onClose={() => pos.setIsPrescriptionModalOpen(false)}
                        isFetchingPrescription={pos.isFetchingPrescription}
                        handlePullPrescription={pos.handlePullPrescription}
                    />

                    <PrescriptionAiCheckModal
                        isOpen={isAiPrescriptionOpen}
                        onClose={() => setIsAiPrescriptionOpen(false)}
                        onApplyToPosCart={(items) => {
                            pos.mergeItemsIntoCart(items);
                            pos.setNotice(`${items.length} item hasil verifikasi resep dimasukkan ke keranjang.`);
                        }}
                    />

                    <PosRxRequiredModal
                        medicine={pos.pendingRxMedicine}
                        onClose={() => pos.setPendingRxMedicine(null)}
                        onOpenPrescriptionQueue={() => pos.setIsPrescriptionModalOpen(true)}
                    />

                    <SimulationModal
                        isOpen={pos.showSimulationModal}
                        onClose={() => pos.setShowSimulationModal(false)}
                        simulationType={pos.simulationType}
                        payments={pos.payments}
                        formatRupiah={formatRupiah}
                        executeFinalCheckout={pos.executeFinalCheckout}
                        isProcessing={pos.isProcessing}
                    />

                    <ReceiptModal
                        sale={pos.completedSale}
                        onClose={() => pos.setCompletedSale(null)}
                        onPrint={printReceiptFromDom}
                        formatRupiah={formatRupiah}
                    />
                </>
            )}
        </AuthenticatedLayout>
    );
}
