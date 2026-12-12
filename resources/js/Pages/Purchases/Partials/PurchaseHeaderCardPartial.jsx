import React, { useRef } from 'react';
import InputError from '@/Components/InputError';
import { UploadIcon, ScanIcon, EyeIcon } from '@/Components/Shared/Icons';
import { VISION_MODEL_OPTIONS } from '@/Services/aiExtractionClient';
import { confidenceInputClass, ConfidenceBadge } from './ConfidenceFieldHelper';
import PurchaseHeaderBannersPartial from './PurchaseHeaderBannersPartial';
import PurchaseSupplierFieldPartial from './PurchaseSupplierFieldPartial';

const PRIMARY_BTN = 'px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-[#48CFA4] text-white hover:bg-[#3bb890] shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] whitespace-nowrap cursor-pointer';

export default function PurchaseHeaderCardPartial({
    data, errors, supplierList, isScanning, scanElapsed = 0, onCancelScan,
    previewUrl, extractionMeta, headerConfidences, lowConfidenceCount,
    selectedModel, onModelChange,
    onHeaderFieldChange, onFileSelected, onScanAI, onRescanAI, onOpenPreview,
    unregisteredSupplier, setUnregisteredSupplier, onOpenQuickAddSupplierModal,
}) {
    const fileInputRef = useRef(null);
    const progressLabel = scanElapsed < 5
        ? 'Mengompresi gambar & mengirim ke server inferensi...'
        : 'Memproses gambar faktur & mencocokkan katalog obat...';

    return (
        <div className="bg-white dark:bg-[#1E272E] p-5 sm:p-7 rounded-3xl shadow-sm border border-slate-200/80 dark:border-slate-800 relative overflow-hidden">
            {isScanning && (
                <div className="absolute inset-0 bg-white/90 dark:bg-[#1E272E]/90 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-4 text-center">
                    <div className="w-9 h-9 border-4 border-[#48CFA4]/30 border-t-[#48CFA4] rounded-full animate-spin mb-2.5" />
                    <p className="text-slate-900 dark:text-white font-bold text-xs sm:text-sm">{progressLabel}</p>
                    <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-0.5 mb-3">Waktu berjalan: {scanElapsed} dtk</p>
                    {onCancelScan && (
                        <button type="button" onClick={onCancelScan} className="px-4 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-[#151E24] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 cursor-pointer">
                            Batal
                        </button>
                    )}
                </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 pb-4 border-b border-slate-200/80 dark:border-slate-800 gap-3">
                <div>
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="w-2 h-5 bg-[#48CFA4] rounded-full" /> Informasi Dokumen Pembelian (PBF)
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {data.attachment ? `Berkas siap: ${data.attachment.name}` : 'Unggah foto faktur PBF untuk pengisian otomatis.'}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <input type="file" accept="image/jpeg,image/png,image/webp" ref={fileInputRef} onChange={onFileSelected} className="hidden" />
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151E24] text-slate-800 dark:text-slate-100 hover:border-[#48CFA4] whitespace-nowrap cursor-pointer">
                        <UploadIcon className="w-4 h-4 text-[#48CFA4]" />
                        <span>{data.attachment ? 'Ganti Faktur' : 'Unggah Faktur'}</span>
                    </button>
                    <select
                        value={selectedModel}
                        onChange={(e) => onModelChange(e.target.value)}
                        disabled={isScanning}
                        aria-label="Pilih Model AI Vision"
                        className="px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151E24] text-slate-800 dark:text-slate-100 focus:border-[#48CFA4] focus:ring-1 focus:ring-[#48CFA4] disabled:opacity-50 cursor-pointer"
                    >
                        {VISION_MODEL_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value} className="bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100">
                                {opt.label}
                            </option>
                        ))}
                    </select>
                    <button type="button" onClick={onScanAI} disabled={!data.attachment || isScanning} className={PRIMARY_BTN}>
                        <ScanIcon className="w-4 h-4" /><span>Ekstrak Faktur</span>
                    </button>
                    {previewUrl && (
                        <button type="button" onClick={onOpenPreview} className="px-3 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 text-[#246A55] dark:text-[#67E2B4] bg-[#EAF5F0] dark:bg-[#253939] border border-[#48CFA4]/30 dark:border-[#30413B] whitespace-nowrap cursor-pointer">
                            <EyeIcon className="w-4 h-4" /><span>Lihat Nota</span>
                        </button>
                    )}
                </div>
            </div>

            <PurchaseHeaderBannersPartial extractionMeta={extractionMeta} lowConfidenceCount={lowConfidenceCount} isScanning={isScanning} onRescan={onRescanAI} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">No. Bukti Penerimaan</label>
                    <input type="text" value={data.internal_receipt_number} disabled className="w-full px-3.5 py-2.5 bg-slate-100 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums font-bold cursor-not-allowed" />
                    <InputError message={errors.internal_receipt_number} className="mt-1" />
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1.5 gap-2">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-200">No. Faktur PBF *</label>
                        <ConfidenceBadge score={headerConfidences.invoice_number} />
                    </div>
                    <input
                        type="text" value={data.invoice_number} required placeholder="INV/2026/001"
                        onChange={(e) => onHeaderFieldChange('invoice_number', e.target.value)}
                        className={confidenceInputClass(headerConfidences.invoice_number, 'w-full px-3.5 py-2.5 rounded-xl text-xs uppercase font-mono tabular-nums font-bold')}
                    />
                    <InputError message={errors.invoice_number} className="mt-1" />
                </div>

                <PurchaseSupplierFieldPartial
                    supplierId={data.supplier_id}
                    supplierList={supplierList}
                    confidenceScore={headerConfidences.supplier_id}
                    error={errors.supplier_id}
                    unregisteredSupplier={unregisteredSupplier}
                    onSupplierChange={(val) => onHeaderFieldChange('supplier_id', val)}
                    onClearUnregistered={() => setUnregisteredSupplier(null)}
                    onOpenQuickAddSupplierModal={onOpenQuickAddSupplierModal}
                />

                <div>
                    <div className="flex items-center justify-between mb-1.5 gap-2">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Tanggal Faktur *</label>
                        <ConfidenceBadge score={headerConfidences.purchase_date} />
                    </div>
                    <input
                        type="date" value={data.purchase_date} required
                        onChange={(e) => onHeaderFieldChange('purchase_date', e.target.value)}
                        className={confidenceInputClass(headerConfidences.purchase_date, 'w-full px-3.5 py-2.5 rounded-xl text-xs font-mono tabular-nums font-medium')}
                    />
                    <InputError message={errors.purchase_date} className="mt-1" />
                </div>
            </div>
        </div>
    );
}
