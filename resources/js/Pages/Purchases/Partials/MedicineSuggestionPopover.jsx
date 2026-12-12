import React, { useRef, useState } from 'react';
import FloatingPopover from '@/Components/Shared/FloatingPopover';
import { LightbulbIcon, PlusIcon } from '@/Components/Shared/Icons';

export default function MedicineSuggestionPopover({
    item,
    index,
    onSelectCandidate,
    onOpenQuickAddMedicine,
}) {
    const [open, setOpen] = useState(false);
    const btnRef = useRef(null);
    const candidates = item.candidates || [];
    const hasHint = !item.medicine_id && (candidates.length > 0 || Boolean(item.raw_name));

    return (
        <>
            <button
                ref={btnRef}
                type="button"
                onClick={() => setOpen((v) => !v)}
                title="Saran Obat & Tambah Obat Baru"
                aria-label="Saran Obat & Tambah Obat Baru"
                className={`w-9 h-9 shrink-0 rounded-xl border inline-flex items-center justify-center relative transition-colors cursor-pointer ${
                    hasHint
                        ? 'bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100 dark:bg-amber-500/15 dark:border-amber-500/40 dark:text-amber-300'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-[#48CFA4] hover:text-[#246A55] dark:bg-[#151E24] dark:border-slate-700 dark:text-slate-300 dark:hover:text-[#67E2B4]'
                }`}
            >
                <LightbulbIcon className="w-4 h-4" />
                {hasHint && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#1E272E]" />}
            </button>

            <FloatingPopover open={open} anchorRef={btnRef} onClose={() => setOpen(false)} width={300}>
                <div className="p-3.5 space-y-2.5 text-xs">
                    <div className="border-b border-slate-200 dark:border-slate-700 pb-2">
                        <p className="font-bold text-slate-900 dark:text-white">Saran &amp; Katalog Obat</p>
                        {item.raw_name && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 truncate" title={item.raw_name}>
                                Terbaca di nota: <span className="font-semibold">"{item.raw_name}"</span>
                            </p>
                        )}
                    </div>

                    {candidates.length > 0 ? (
                        <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Kandidat mirip di katalog:</p>
                            {candidates.slice(0, 4).map((cand) => (
                                <button
                                    key={cand.id}
                                    type="button"
                                    onClick={() => { onSelectCandidate(cand.id); setOpen(false); }}
                                    className="w-full text-left px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-[#EAF5F0] hover:border-[#48CFA4] dark:bg-[#151E24] dark:hover:bg-[#253939] transition-colors cursor-pointer"
                                >
                                    <span className="font-bold text-slate-900 dark:text-white block truncate">{cand.name}</span>
                                    <span className="text-[10px] font-mono text-slate-600 dark:text-slate-300">{cand.sku} &bull; {cand.base_unit}</span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            {item.medicine_id ? 'Obat katalog sudah dipilih. Anda juga dapat menambah master obat baru.' : 'Tidak ditemukan nama serupa di katalog.'}
                        </p>
                    )}

                    <button
                        type="button"
                        onClick={() => { setOpen(false); onOpenQuickAddMedicine(index, item); }}
                        className="w-full py-2 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 bg-[#48CFA4] hover:bg-[#3bb890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] cursor-pointer"
                    >
                        <PlusIcon className="w-3.5 h-3.5" />
                        <span>+ Obat Baru</span>
                    </button>
                </div>
            </FloatingPopover>
        </>
    );
}
