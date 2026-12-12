import React, { useRef } from 'react';
import { UploadIcon, ScanIcon, AlertTriangleIcon, RestoreIcon, EyeIcon } from '@/Components/Shared/Icons';
import { isLowConfidence, formatConfidencePct, VISION_MODEL_OPTIONS } from '@/Services/aiExtractionClient';
import { cleanAiString } from './prescriptionAiMapper';

const BASE_INPUT = 'w-full px-3 py-2 rounded-xl text-xs font-medium transition-colors focus:ring-2 focus:ring-[#48CFA4]/30 focus:border-[#48CFA4]';
const NORMAL_INPUT = 'bg-white dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100';
const LOW_CONF_INPUT = 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-400 dark:border-amber-500/80 ring-2 ring-amber-400/20 text-slate-900 dark:text-amber-100';

const HEADER_FIELDS = [
    { key: 'patient_name', label: 'Nama pasien', type: 'text', placeholder: 'Nama pasien' },
    { key: 'doctor_name', label: 'Nama dokter', type: 'text', placeholder: 'dr. Nama Dokter' },
    { key: 'prescription_date', label: 'Tanggal resep', type: 'date', placeholder: '' },
];

export default function PrescriptionUploadPane({
    file, previewUrl, isExtracting, meta, header, headerConfidences,
    selectedModel, onModelChange, onOpenPreview, onSelectFile, onRunExtract, onHeaderChange,
}) {
    const inputRef = useRef(null);

    const handleDrop = (e) => {
        e.preventDefault();
        const dropped = e.dataTransfer?.files?.[0];
        if (dropped) onSelectFile(dropped);
    };

    const handleThumbnailClick = () => {
        if (previewUrl) onOpenPreview?.();
        else if (!isExtracting) inputRef.current?.click();
    };

    const fieldClass = (key) => `${BASE_INPUT} ${isLowConfidence(headerConfidences[key]) ? LOW_CONF_INPUT : NORMAL_INPUT}`;

    return (
        <div className="lg:col-span-4 flex flex-col gap-3 bg-slate-50/80 dark:bg-[#151D23] p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && onSelectFile(e.target.files[0])} />

            <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={handleThumbnailClick}
                title={previewUrl ? 'Klik untuk melihat foto ukuran penuh' : 'Unggah foto resep dokter'}
                className="relative group rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#48CFA4] dark:hover:border-[#48CFA4] bg-white dark:bg-[#1E272E] overflow-hidden cursor-pointer transition-colors min-h-[155px] flex items-center justify-center"
            >
                {previewUrl ? (
                    <>
                        <img src={previewUrl} alt="Foto Resep" className="max-h-44 w-full object-contain p-2" />
                        <span className="absolute bottom-2 right-2 px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-900/75 text-white inline-flex items-center gap-1 opacity-90 group-hover:opacity-100">
                            <EyeIcon className="w-3 h-3" /> Perbesar
                        </span>
                    </>
                ) : (
                    <div className="p-5 text-center">
                        <div className="w-10 h-10 rounded-xl bg-[#EAF5F0] dark:bg-[#253939] text-[#246A55] dark:text-[#67E2B4] flex items-center justify-center mx-auto mb-2">
                            <UploadIcon className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Unggah foto resep dokter</p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">JPG, PNG, WEBP maks. 5 MB</p>
                    </div>
                )}
            </div>

            <div className="space-y-2">
                <select
                    value={selectedModel}
                    onChange={(e) => onModelChange(e.target.value)}
                    disabled={isExtracting}
                    aria-label="Pilih Model AI Vision"
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E272E] text-slate-800 dark:text-slate-100 focus:border-[#48CFA4] focus:ring-1 focus:ring-[#48CFA4] disabled:opacity-50 cursor-pointer"
                >
                    {VISION_MODEL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value} className="bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100">
                            {opt.label}
                        </option>
                    ))}
                </select>

                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => inputRef.current?.click()} disabled={isExtracting} className="flex-1 px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E272E] text-slate-700 dark:text-slate-200 hover:border-[#48CFA4] disabled:opacity-50 whitespace-nowrap cursor-pointer">
                        {file ? 'Ganti Foto' : 'Pilih Foto'}
                    </button>
                    {previewUrl && (
                        <button type="button" onClick={onOpenPreview} className="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 text-[#246A55] dark:text-[#67E2B4] bg-[#EAF5F0] dark:bg-[#253939] border border-[#48CFA4]/30 dark:border-[#30413B] whitespace-nowrap cursor-pointer">
                            <EyeIcon className="w-3.5 h-3.5" /><span>Lihat Foto</span>
                        </button>
                    )}
                    <button type="button" onClick={() => onRunExtract(false)} disabled={!file || isExtracting} className="flex-1 px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 bg-[#48CFA4] hover:bg-[#3AB890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] disabled:opacity-50 whitespace-nowrap cursor-pointer">
                        <ScanIcon className="w-4 h-4" />
                        <span>{isExtracting ? 'Memindai...' : 'Scan Resep'}</span>
                    </button>
                </div>
            </div>

            {meta && (
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                        <span className="text-slate-700 dark:text-slate-200 truncate">{meta.model_name}</span>
                        <div className="flex items-center gap-1.5 font-bold shrink-0">
                            <span className="text-slate-600 dark:text-slate-300">{meta.processing_time_ms} ms</span>
                            <span className={isLowConfidence(meta.confidence_score) ? 'text-amber-700 dark:text-amber-300' : 'text-[#246A55] dark:text-[#67E2B4]'}>
                                {formatConfidencePct(meta.confidence_score)}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                        {meta.from_cache ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30">Dari Cache</span>
                        ) : (
                            <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">Hasil inferensi baru</span>
                        )}
                        <button type="button" onClick={() => onRunExtract(true)} disabled={isExtracting} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-50 hover:bg-slate-100 dark:bg-[#151E24] dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50 cursor-pointer">
                            <RestoreIcon className="w-3 h-3" /><span>Scan Ulang</span>
                        </button>
                    </div>
                </div>
            )}

            <div className="space-y-2.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                {HEADER_FIELDS.map(({ key, label, type, placeholder }) => (
                    <div key={key}>
                        <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200">{label}</label>
                            {isLowConfidence(headerConfidences[key]) && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums font-bold text-amber-700 dark:text-amber-300">
                                    <AlertTriangleIcon className="w-3 h-3" />{formatConfidencePct(headerConfidences[key])}
                                </span>
                            )}
                        </div>
                        <input type={type} value={cleanAiString(header[key])} placeholder={placeholder} onChange={(e) => onHeaderChange(key, e.target.value)} className={fieldClass(key)} />
                    </div>
                ))}
            </div>
        </div>
    );
}
