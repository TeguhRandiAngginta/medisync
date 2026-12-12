import React from 'react';
import { CheckCircleIcon, AlertTriangleIcon, RestoreIcon } from '@/Components/Shared/Icons';
import { formatConfidencePct } from '@/Services/aiExtractionClient';

export default function PurchaseHeaderBannersPartial({
    extractionMeta,
    lowConfidenceCount,
    isScanning,
    onRescan,
}) {
    if (!extractionMeta) return null;

    return (
        <div className="mb-4 py-2 px-3.5 rounded-xl bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700/90 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-200">
                {lowConfidenceCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                        <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                        <span>{lowConfidenceCount} kolom memiliki keyakinan &lt; 85% (periksa sebelum simpan)</span>
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircleIcon className="w-4 h-4 shrink-0" />
                        <span>Seluruh kolom memenuhi ambang keyakinan &ge; 85%</span>
                    </span>
                )}

                {extractionMeta.from_cache && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30">
                        Dari Cache
                    </span>
                )}
            </div>

            <div className="flex items-center gap-2.5">
                <span className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300">
                    {extractionMeta.model_name} &bull; {extractionMeta.processing_time_ms} ms &bull; {formatConfidencePct(extractionMeta.confidence_score)}
                </span>
                {onRescan && (
                    <button
                        type="button"
                        onClick={onRescan}
                        disabled={isScanning}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#48CFA4] disabled:opacity-50 cursor-pointer"
                    >
                        <RestoreIcon className="w-3.5 h-3.5" />
                        <span>Scan Ulang</span>
                    </button>
                )}
            </div>
        </div>
    );
}
