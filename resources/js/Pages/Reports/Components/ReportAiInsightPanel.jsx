import React from 'react';
import { LightbulbIcon, AlertTriangleIcon, CloseIcon } from '@/Components/Shared/Icons';

export default function ReportAiInsightPanel({ insight, isLoading, error, onClose, formatRupiah }) {
    if (!isLoading && !error && !insight) return null;

    return (
        <div className="bg-white dark:bg-[#1E272E] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 bg-[#EAF5F0]/60 dark:bg-[#253939]/50">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#48CFA4] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B] flex items-center justify-center shrink-0">
                        <LightbulbIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">Analisis Bisnis AI</h3>
                        {insight && (
                            <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 truncate">
                                {insight.model_name} | {insight.processing_time_ms} ms
                            </p>
                        )}
                    </div>
                </div>
                {!isLoading && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup Panel Analisis AI"
                        className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                    >
                        <CloseIcon className="w-4 h-4" />
                    </button>
                )}
            </div>

            <div className="p-5 space-y-4">
                {isLoading && (
                    <div className="flex items-center gap-3 py-4">
                        <div className="w-6 h-6 border-2 border-[#48CFA4]/30 border-t-[#48CFA4] rounded-full animate-spin shrink-0" />
                        <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Menganalisis omzet, margin laba, dan risiko kedaluwarsa batch...
                        </p>
                    </div>
                )}

                {error && !isLoading && (
                    <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                        <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {insight && !isLoading && (
                    <>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                            {insight.summary}
                        </p>

                        {insight.risk_alert && (
                            <div className="p-3.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300/80 dark:border-amber-600/50 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
                                <AlertTriangleIcon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                <div>
                                    <span className="font-extrabold block mb-0.5">Peringatan Risiko</span>
                                    <span>{insight.risk_alert}</span>
                                </div>
                            </div>
                        )}

                        <div>
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                                Rekomendasi Aksi
                            </h4>
                            <ol className="space-y-2">
                                {(insight.recommendations || []).map((rec, idx) => (
                                    <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 bg-slate-50/80 dark:bg-[#151E24] p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                        <span className="w-5 h-5 rounded-md bg-[#EAF5F0] dark:bg-[#253939] text-[#246A55] dark:text-[#67E2B4] font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                                            {idx + 1}
                                        </span>
                                        <span className="leading-relaxed">{rec}</span>
                                    </li>
                                ))}
                            </ol>
                        </div>

                        {insight.metrics && (
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                <span>Margin: <strong className="text-slate-800 dark:text-slate-100">{insight.metrics.margin_pct}%</strong></span>
                                <span>Stok Menipis: <strong className="text-slate-800 dark:text-slate-100">{insight.metrics.low_stock_count}</strong></span>
                                <span>Batch ED &le; 90h: <strong className="text-slate-800 dark:text-slate-100">{insight.metrics.critical_batches_count} ({formatRupiah(insight.metrics.critical_batches_value)})</strong></span>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
