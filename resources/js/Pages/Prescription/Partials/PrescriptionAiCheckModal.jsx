import React, { useState } from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import ImageZoomPreviewModal from '@/Components/Shared/ImageZoomPreviewModal';
import { CloseIcon, CartIcon, DocumentIcon, ScanIcon, AlertTriangleIcon } from '@/Components/Shared/Icons';
import usePrescriptionAiCheck from './usePrescriptionAiCheck';
import PrescriptionUploadPane from './PrescriptionUploadPane';
import PrescriptionAvailabilityTable from './PrescriptionAvailabilityTable';

export default function PrescriptionAiCheckModal({
    isOpen,
    onClose,
    onApplyToPosCart = null,
    onApplyToPrescriptionForm = null,
}) {
    const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
    const ai = usePrescriptionAiCheck({ onClose, onApplyToPosCart, onApplyToPrescriptionForm });

    if (!isOpen) return null;

    const handleClose = () => {
        if (ai.isExtracting) ai.handleCancelExtract();
        onClose();
    };

    return (
        <ModalPortal onClose={handleClose} zClass="z-[60]" padding="p-2.5 sm:p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-5xl w-[95vw] max-h-[90vh] flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#EAF5F0] dark:bg-[#253939] text-[#246A55] dark:text-[#67E2B4] flex items-center justify-center shrink-0">
                            <ScanIcon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">Scan Resep</h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">Verifikasi stok layak jual FEFO, estimasi harga, dan substitusi zat aktif.</p>
                        </div>
                    </div>
                    <button type="button" onClick={handleClose} aria-label="Tutup" className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 sm:p-5 overflow-y-auto flex-1 custom-scrollbar space-y-4">
                    {ai.errorMsg && (
                        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                            <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                            <span>{ai.errorMsg}</span>
                        </div>
                    )}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
                        <PrescriptionUploadPane
                            file={ai.file}
                            previewUrl={ai.previewUrl}
                            isExtracting={ai.isExtracting}
                            meta={ai.extractionMeta}
                            header={ai.header}
                            headerConfidences={ai.headerConfidences}
                            selectedModel={ai.selectedModel}
                            onModelChange={ai.setSelectedModel}
                            onOpenPreview={() => setIsImagePreviewOpen(true)}
                            onSelectFile={ai.handleSelectFile}
                            onRunExtract={ai.handleRunExtract}
                            onHeaderChange={ai.handleHeaderChange}
                        />
                        <PrescriptionAvailabilityTable
                            items={ai.items}
                            isExtracting={ai.isExtracting}
                            elapsedSec={ai.elapsedSec}
                            onCancelExtract={ai.handleCancelExtract}
                            estimatedTotal={ai.estimatedTotal}
                            minSellableDays={ai.extractionMeta?.min_sellable_days || 30}
                            onUpdateRow={ai.handleUpdateRow}
                            onSelectAlternative={ai.handleSelectAlternative}
                            onResetAlternative={ai.handleResetAlternative}
                        />
                    </div>
                </div>

                <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#151E24] border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 shrink-0">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                        Periksa kembali kolom dengan skor keyakinan &lt; 85% sebelum melanjutkan.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 justify-end">
                        <button type="button" onClick={handleClose} className="px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                            Tutup
                        </button>
                        <button type="button" onClick={ai.handleProceedPrescription} disabled={ai.items.length === 0 || ai.isExtracting} className="px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-white dark:bg-[#1E272E] border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 hover:border-[#48CFA4] disabled:opacity-40 cursor-pointer">
                            <DocumentIcon className="w-4 h-4" />
                            <span>Catat Resep ({ai.resolvedCatalogItems.length})</span>
                        </button>
                        <button type="button" onClick={ai.handleProceedPos} disabled={ai.posReadyItems.length === 0 || ai.isExtracting} className="px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-[#48CFA4] hover:bg-[#3AB890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] shadow-sm disabled:opacity-40 cursor-pointer">
                            <CartIcon className="w-4 h-4" />
                            <span>Lanjut POS ({ai.posReadyItems.length})</span>
                        </button>
                    </div>
                </div>
            </div>

            <ImageZoomPreviewModal
                isOpen={isImagePreviewOpen}
                onClose={() => setIsImagePreviewOpen(false)}
                imageUrl={ai.previewUrl}
                title="Preview Foto Resep Dokter"
            />
        </ModalPortal>
    );
}
