import React from 'react';
import { AlertTriangleIcon } from '@/Components/Shared/Icons';
import { isLowConfidence, formatConfidencePct } from '@/Services/aiExtractionClient';

const NORMAL_FIELD = 'bg-white dark:bg-[#151E24] border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:border-[#48CFA4] focus:ring-2 focus:ring-[#48CFA4]/20';
const LOW_CONF_FIELD = 'bg-amber-50/45 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/60 text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:ring-2 focus:ring-amber-400/20';

export function confidenceInputClass(score, baseClass = '') {
    return `${baseClass} border transition-colors ${isLowConfidence(score) ? LOW_CONF_FIELD : NORMAL_FIELD}`.trim();
}

export function ConfidenceBadge({ score, compact = false }) {
    if (!isLowConfidence(score)) return null;

    return (
        <span
            title="Skor keyakinan di bawah 85%. Periksa kembali terhadap fisik nota faktur."
            className={`inline-flex items-center gap-1 rounded-md font-mono tabular-nums font-bold bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35 ${
                compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[10px]'
            }`}
        >
            <AlertTriangleIcon className="w-3 h-3 shrink-0" />
            <span>{formatConfidencePct(score)}</span>
        </span>
    );
}
