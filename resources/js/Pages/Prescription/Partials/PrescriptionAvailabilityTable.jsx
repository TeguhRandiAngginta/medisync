import React from 'react';
import { DocumentIcon } from '@/Components/Shared/Icons';
import PrescriptionAvailabilityRow from './PrescriptionAvailabilityRow';

const formatRp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

function getProgressMessage(sec) {
    if (sec < 5) return 'Mengompresi gambar resep & mengirim ke mesin inferensi...';
    if (sec < 12) return 'Memproses tulisan resep & mengekstrak daftar obat...';
    return 'Mencocokkan katalog obat & memeriksa stok layak jual FEFO...';
}

export default function PrescriptionAvailabilityTable({
    items,
    isExtracting,
    elapsedSec = 0,
    onCancelExtract,
    estimatedTotal = 0,
    minSellableDays = 30,
    onUpdateRow,
    onSelectAlternative,
    onResetAlternative,
}) {
    const counts = items.reduce(
        (acc, item) => {
            const stock = item.selected_alternative ? item.selected_alternative.sellable_stock : item.sellable_stock;
            const status = stock <= 0 ? 'OUT_OF_STOCK' : (stock < item.requested_qty ? 'LOW_STOCK' : 'AVAILABLE');
            acc[status] = (acc[status] || 0) + 1;
            return acc;
        },
        { AVAILABLE: 0, LOW_STOCK: 0, OUT_OF_STOCK: 0 }
    );

    return (
        <div className="lg:col-span-8 flex flex-col min-h-[320px]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 whitespace-nowrap">
                        Tersedia <strong className="font-mono tabular-nums ml-0.5">{counts.AVAILABLE}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 whitespace-nowrap">
                        Terbatas <strong className="font-mono tabular-nums ml-0.5">{counts.LOW_STOCK}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 whitespace-nowrap">
                        Kosong <strong className="font-mono tabular-nums ml-0.5">{counts.OUT_OF_STOCK}</strong>
                    </span>
                </div>
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Stok FEFO &gt; {minSellableDays} hari
                </span>
            </div>

            <div className="flex-1 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#1E272E] relative flex flex-col">
                {isExtracting && (
                    <div className="absolute inset-0 z-10 bg-white/90 dark:bg-[#1E272E]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                        <div className="w-9 h-9 border-4 border-[#48CFA4]/25 border-t-[#48CFA4] rounded-full animate-spin mb-3" />
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{getProgressMessage(elapsedSec)}</p>
                        <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-1 mb-4">
                            Waktu berjalan: {elapsedSec} dtk
                        </p>
                        {onCancelExtract && (
                            <button
                                type="button"
                                onClick={onCancelExtract}
                                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-[#151E24] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 cursor-pointer"
                            >
                                Batal
                            </button>
                        )}
                    </div>
                )}

                {items.length === 0 ? (
                    <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center p-6 text-center">
                        <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-[#151E24] text-slate-500 dark:text-slate-300 flex items-center justify-center mb-3">
                            <DocumentIcon className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Belum ada rincian resep</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm mt-1">
                            Unggah foto resep lalu klik Scan Resep untuk memeriksa ketersediaan stok, estimasi harga, dan alternatif zat aktif.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto flex-1 max-h-[46vh] custom-scrollbar">
                            <table className="block lg:table w-full text-left border-collapse">
                                <thead className="hidden lg:table-header-group sticky top-0 z-[1] bg-slate-50 dark:bg-[#151E24] text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                                    <tr>
                                        <th className="px-3.5 py-2.5">Obat &amp; Katalog</th>
                                        <th className="px-2.5 py-2.5 whitespace-nowrap">Diminta</th>
                                        <th className="px-2.5 py-2.5">Signa</th>
                                        <th className="px-3 py-2.5 text-right whitespace-nowrap">Stok FEFO</th>
                                        <th className="px-3 py-2.5 text-right whitespace-nowrap">Subtotal</th>
                                        <th className="px-3.5 py-2.5 text-right whitespace-nowrap">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="block lg:table-row-group">
                                    {items.map((item, idx) => (
                                        <PrescriptionAvailabilityRow
                                            key={`${item.extracted_name}-${idx}`}
                                            item={item}
                                            index={idx}
                                            onUpdateRow={onUpdateRow}
                                            onSelectAlternative={onSelectAlternative}
                                            onResetAlternative={onResetAlternative}
                                        />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="px-4 py-3 bg-slate-50 dark:bg-[#151E24] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Estimasi Total Item Tersedia</span>
                            <span className="text-sm sm:text-base font-mono tabular-nums font-extrabold text-[#246A55] dark:text-[#67E2B4]">
                                {formatRp(estimatedTotal)}
                            </span>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
