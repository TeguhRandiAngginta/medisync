import React from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { CloseIcon } from '@/Components/Shared/Icons';

const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

export default function ReportCalendar({
    calendarMonth,
    calendarData,
    selectedDate,
    setSelectedDate,
    daySales = [],
    isDayLoading = false,
    formatRupiah,
}) {
    const calDate = calendarMonth ? new Date(calendarMonth) : new Date();
    const currentYear = Number.isNaN(calDate.getFullYear()) ? new Date().getFullYear() : calDate.getFullYear();
    const currentMonth = Number.isNaN(calDate.getMonth()) ? new Date().getMonth() : calDate.getMonth();
    const daysInMonth = getDaysInMonth(currentYear, currentMonth);
    const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
    const monthName = calDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

    const selectedDateTransactions = selectedDate && daySales
        ? daySales.filter((sale) => String(sale.sale_date).startsWith(selectedDate))
        : [];

    return (
        <div className="p-4 sm:p-6 relative">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Periode Bulan: <span className="text-[#246A55] dark:text-[#67E2B4]">{monthName}</span>
                </h3>
            </div>

            <div className="overflow-x-auto custom-scrollbar pb-1">
                <div className="grid grid-cols-7 gap-2 min-w-[560px] text-center">
                    {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
                        <div key={day} className="text-xs font-extrabold text-slate-600 dark:text-slate-300 uppercase tracking-wider py-2">
                            {day}
                        </div>
                    ))}
                    {Array.from({ length: firstDay }).map((_, i) => (
                        <div key={`empty-${i}`} className="h-24 rounded-xl bg-slate-50/70 dark:bg-[#151E24]/40 border border-transparent" />
                    ))}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                        const dayNum = i + 1;
                        const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                        const hasData = calendarData && calendarData[dateStr];

                        return (
                            <button
                                key={dayNum}
                                type="button"
                                disabled={!hasData}
                                onClick={() => hasData && setSelectedDate(dateStr)}
                                className={`h-24 rounded-xl border p-2.5 flex flex-col justify-between transition-colors w-full text-left ${
                                    hasData
                                        ? 'cursor-pointer hover:border-[#48CFA4] border-[#48CFA4]/50 bg-[#EAF5F0]/50 dark:bg-[#253939]/50'
                                        : 'cursor-default border-slate-200/70 dark:border-slate-800 bg-white dark:bg-[#1E272E]'
                                }`}
                            >
                                <div className="flex justify-between items-start w-full">
                                    <span className={`text-xs font-mono tabular-nums font-extrabold ${hasData ? 'text-[#246A55] dark:text-[#67E2B4]' : 'text-slate-500 dark:text-slate-400'}`}>
                                        {dayNum}
                                    </span>
                                    {hasData && <span className="w-2 h-2 rounded-full bg-[#48CFA4]" />}
                                </div>
                                {hasData && (
                                    <div className="mt-auto w-full">
                                        <div className="text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300 font-bold truncate">
                                            {hasData.transactions} struk
                                        </div>
                                        <div className="text-xs font-mono tabular-nums font-extrabold text-slate-900 dark:text-white truncate">
                                            {formatRupiah(hasData.revenue)}
                                        </div>
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {selectedDate && (
                <ModalPortal>
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                        <div className="bg-white dark:bg-[#1E272E] rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col max-h-[85vh]">
                            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/70 dark:bg-[#151E24]/70 rounded-t-2xl">
                                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                                    Rincian Tanggal <span className="font-mono tabular-nums text-[#246A55] dark:text-[#67E2B4]">{selectedDate}</span>
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setSelectedDate(null)}
                                    title="Tutup"
                                    className="w-8 h-8 rounded-xl bg-white dark:bg-[#212E36] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                                >
                                    <CloseIcon className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="overflow-y-auto p-5 custom-scrollbar space-y-2.5">
                                {isDayLoading && selectedDateTransactions.length === 0 && (
                                    <p className="text-center text-xs text-slate-600 dark:text-slate-300 py-6">Memuat rincian transaksi...</p>
                                )}
                                {!isDayLoading && selectedDateTransactions.length === 0 && (
                                    <p className="text-center text-xs text-slate-600 dark:text-slate-300 py-6">Tidak ada transaksi pada tanggal ini.</p>
                                )}
                                {selectedDateTransactions.map((tx) => (
                                    <div key={tx.id} className="flex justify-between items-center gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#151E24]">
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-sm text-slate-900 dark:text-white font-mono tabular-nums truncate">{tx.invoice_number}</h4>
                                            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">Kasir: {tx.user?.name || '-'}</p>
                                        </div>
                                        <div className="text-right shrink-0 whitespace-nowrap">
                                            <div className="font-mono tabular-nums font-extrabold text-sm text-slate-900 dark:text-[#67E2B4]">
                                                {formatRupiah(tx.total_amount)}
                                            </div>
                                            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase">{tx.payment_method}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
