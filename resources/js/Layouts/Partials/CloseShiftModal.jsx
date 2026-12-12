import React from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';

export default function CloseShiftModal({
    isOpen,
    onClose,
    closingAmount,
    setClosingAmount,
    closingNotes,
    setClosingNotes,
    isClosingShift,
    onSubmit,
}) {
    if (!isOpen) return null;

    return (
        <ModalPortal onClose={!isClosingShift ? onClose : undefined} zClass="z-[70]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] p-6 rounded-3xl shadow-2xl max-w-sm w-full border border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">Tutup Shift Kasir</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
                    Hitung uang tunai fisik di laci kasir saat ini untuk rekonsiliasi laporan.
                </p>

                <form onSubmit={onSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Total Uang Tunai Fisik (Rp) *</label>
                        <input
                            type="number"
                            min="0"
                            required
                            autoFocus
                            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-[#151E24] border border-slate-300 dark:border-slate-700 rounded-xl focus:border-[#48CFA4] focus:ring-2 focus:ring-[#48CFA4]/20 text-slate-900 dark:text-white font-mono tabular-nums text-base font-bold"
                            value={closingAmount}
                            onChange={(e) => setClosingAmount(e.target.value)}
                            placeholder="Contoh: 1500000"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Catatan Kasir</label>
                        <textarea
                            className="w-full px-4 py-2 bg-slate-50 dark:bg-[#151E24] border border-slate-300 dark:border-slate-700 rounded-xl focus:border-[#48CFA4] focus:ring-2 focus:ring-[#48CFA4]/20 text-slate-900 dark:text-white text-xs resize-none h-20"
                            value={closingNotes}
                            onChange={(e) => setClosingNotes(e.target.value)}
                            placeholder="Keterangan selisih atau kejadian khusus..."
                        />
                    </div>
                    <div className="flex gap-2.5 pt-2">
                        <button type="button" onClick={onClose} disabled={isClosingShift} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-[#151E24] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs transition-colors cursor-pointer">
                            Batal
                        </button>
                        <button type="submit" disabled={isClosingShift} className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs shadow-sm disabled:opacity-50 transition-colors cursor-pointer">
                            {isClosingShift ? 'Memproses...' : 'Akhiri Shift'}
                        </button>
                    </div>
                </form>
            </div>
        </ModalPortal>
    );
}
