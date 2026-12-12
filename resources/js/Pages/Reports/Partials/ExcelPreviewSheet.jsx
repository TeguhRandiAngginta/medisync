import React from 'react';
import { SpreadsheetIcon, CloseIcon, AlertTriangleIcon } from '@/Components/Shared/Icons';

export default function ExcelPreviewSheet({ preview, isLoading, error, onClosePreview }) {
    if (!isLoading && !error && !preview) return null;

    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#151E24] overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E272E] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#EAF5F0] text-[#246A55] border border-[#48CFA4]/40 dark:bg-[#253939] dark:text-[#67E2B4] dark:border-[#30413B] shrink-0">
                        <SpreadsheetIcon className="w-3.5 h-3.5" />
                        <span>Sheet1</span>
                    </span>
                    {preview && (
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {preview.title}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {preview && (
                        <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-600 dark:text-slate-300">
                            {preview.rows.length} / {preview.total_rows} baris
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={onClosePreview}
                        title="Tutup Pratinjau"
                        className="w-6 h-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151E24] text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center cursor-pointer"
                    >
                        <CloseIcon className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {isLoading && (
                <div className="py-10 px-4 flex flex-col items-center justify-center text-center">
                    <div className="w-7 h-7 border-2 border-[#48CFA4]/30 border-t-[#48CFA4] rounded-full animate-spin mb-2.5" />
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Menyiapkan pratinjau lembar kerja Excel...</p>
                </div>
            )}

            {error && !isLoading && (
                <div className="p-3.5 flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15">
                    <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {preview && !isLoading && (
                <>
                    <div className="overflow-x-auto max-h-[260px] overflow-y-auto custom-scrollbar bg-white dark:bg-[#1E272E]">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead className="sticky top-0 z-10 bg-[#EAF5F0] dark:bg-[#1D312C] text-[#1E3A34] dark:text-[#67E2B4]">
                                <tr>
                                    <th className="w-9 px-2 py-2 text-center font-mono text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#151E24] text-slate-600 dark:text-slate-300">
                                        #
                                    </th>
                                    {(preview.columns || []).map((col, idx) => (
                                        <th
                                            key={idx}
                                            className={`px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider border border-slate-200 dark:border-slate-700 whitespace-nowrap ${
                                                preview.alignments?.[idx] === 'right'
                                                    ? 'text-right'
                                                    : preview.alignments?.[idx] === 'center'
                                                        ? 'text-center'
                                                        : 'text-left'
                                            }`}
                                        >
                                            {col}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {preview.rows.length > 0 ? (
                                    preview.rows.map((row, rIdx) => (
                                        <tr key={rIdx} className="even:bg-slate-50/70 dark:even:bg-[#182228] hover:bg-[#EAF5F0]/40 dark:hover:bg-[#253939]/40">
                                            <td className="px-2 py-1.5 text-center font-mono tabular-nums text-[11px] font-semibold bg-slate-50 dark:bg-[#151E24] text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700/80">
                                                {rIdx + 1}
                                            </td>
                                            {row.map((cell, cIdx) => {
                                                const align = preview.alignments?.[cIdx] || 'left';
                                                return (
                                                    <td
                                                        key={cIdx}
                                                        className={`px-3 py-1.5 border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 whitespace-nowrap ${
                                                            align === 'right'
                                                                ? 'text-right font-mono tabular-nums font-semibold'
                                                                : align === 'center'
                                                                    ? 'text-center font-semibold'
                                                                    : 'text-left'
                                                        }`}
                                                    >
                                                        {cell}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={(preview.columns?.length || 5) + 1} className="px-4 py-8 text-center text-xs text-slate-600 dark:text-slate-300">
                                            Tidak ada baris data pada periode yang dipilih.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {preview.total_rows > preview.rows.length && (
                        <div className="px-3.5 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151E24] text-[11px] text-slate-600 dark:text-slate-300">
                            Menampilkan {preview.rows.length} baris pertama ({preview.period_label}). Seluruh <strong className="font-mono tabular-nums">{preview.total_rows}</strong> baris akan diunduh ke berkas .xlsx.
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
