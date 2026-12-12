import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { DownloadIcon, TableGridIcon, CalendarIcon, ChartBarIcon, LightbulbIcon } from '@/Components/Shared/Icons';
import Pagination from '@/Components/Pagination';
import ExportModal from './Components/ExportModal';
import ReportTable from './Components/ReportTable';
import ReportCalendar from './Components/ReportCalendar';
import ReportStockLedger from './Components/ReportStockLedger';
import ReportAiInsightPanel from './Components/ReportAiInsightPanel';
import ReportFilterBar from './Partials/ReportFilterBar';
import ReportKpiCards from './Partials/ReportKpiCards';
import useReportPage from './Partials/useReportPage';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

const VIEW_TABS = [
    { key: 'table', label: 'Transaksi', title: 'Tabel Transaksi Penjualan', Icon: TableGridIcon },
    { key: 'calendar', label: 'Kalender', title: 'Kalender Omzet Penjualan', Icon: CalendarIcon },
    { key: 'ledger', label: 'Mutasi Stok', title: 'Kartu Stok & Mutasi Obat (Audit Trail)', Icon: ChartBarIcon },
];

export default function Index({
    filters, summary, salesList, calendarData, daySales,
    calendarMonth, currentDate, stockMutations, medicinesList,
}) {
    const state = useReportPage({ filters, currentDate });
    const activeTabMeta = VIEW_TABS.find((t) => t.key === state.activeView) || VIEW_TABS[0];

    return (
        <AuthenticatedLayout header="Laporan Pembukuan">
            <Head title="Laporan & Pembukuan" />

            <div className="space-y-6 pb-10 relative">
                {state.notification && (
                    <div className="fixed top-5 right-5 z-50 bg-white dark:bg-[#1E272E] text-slate-900 dark:text-white px-4 py-3 rounded-2xl shadow-xl border border-[#48CFA4]/50 flex items-center gap-2.5">
                        <span className="w-2 h-2 rounded-full bg-[#48CFA4] shrink-0" />
                        <p className="text-xs font-bold">{state.notification}</p>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            Laporan Pembukuan &amp; Mutasi Stok
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                            Rekapitulasi arus omzet, HPP, laba bersih, serta kartu mutasi stok obat.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        {state.runAiInsight && (
                            <button type="button" onClick={state.runAiInsight} disabled={state.isAiLoading} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-[#48CFA4] hover:text-[#246A55] dark:hover:text-[#67E2B4] transition-colors disabled:opacity-50 cursor-pointer">
                                <LightbulbIcon className="w-4 h-4 text-[#48CFA4]" />
                                <span>{state.isAiLoading ? 'Menganalisis...' : 'Analisis AI'}</span>
                            </button>
                        )}
                        <button type="button" onClick={() => state.setIsExportModalOpen(true)} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#48CFA4] hover:bg-[#3AB890] text-white shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] transition-colors cursor-pointer">
                            <DownloadIcon className="w-4 h-4" />
                            <span>Ekspor Laporan</span>
                        </button>
                    </div>
                </div>

                <ReportFilterBar
                    activePeriod={filters?.period} activeView={state.activeView} medicinesList={medicinesList}
                    selectedMedicineId={state.selectedMedicineId} setSelectedMedicineId={state.setSelectedMedicineId}
                    startDate={state.startDate} setStartDate={state.setStartDate}
                    endDate={state.endDate} setEndDate={state.setEndDate} onFilter={state.handleFilter}
                />

                <ReportKpiCards summary={summary} formatRupiah={formatRupiah} />

                <ReportAiInsightPanel insight={state.aiInsight} isLoading={state.isAiLoading} error={state.aiError} onClose={state.clearAiInsight} formatRupiah={formatRupiah} />

                <div className="bg-white dark:bg-[#1E272E] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center px-5 py-4 gap-3 bg-slate-50/60 dark:bg-[#151E24]/50">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{activeTabMeta.title}</h3>
                        <div className="flex flex-wrap bg-slate-100 dark:bg-[#151E24] p-1 rounded-xl gap-1 w-full sm:w-auto">
                            {VIEW_TABS.map(({ key, label, Icon }) => (
                                <button
                                    key={key} type="button" onClick={() => state.setActiveView(key)}
                                    className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                        state.activeView === key
                                            ? 'bg-white dark:bg-[#1E272E] text-[#246A55] dark:text-[#67E2B4] shadow-sm'
                                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <Icon className="w-3.5 h-3.5" />
                                    <span>{label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {state.activeView === 'table' && (
                        <>
                            <ReportTable salesList={salesList?.data ?? []} formatRupiah={formatRupiah} />
                            <Pagination links={salesList?.links} meta={salesList} />
                        </>
                    )}
                    {state.activeView === 'calendar' && (
                        <ReportCalendar calendarMonth={calendarMonth} calendarData={calendarData} selectedDate={state.selectedDate} setSelectedDate={state.setSelectedDate} daySales={daySales} isDayLoading={state.isDayLoading} formatRupiah={formatRupiah} />
                    )}
                    {state.activeView === 'ledger' && (
                        <>
                            <ReportStockLedger stockMutations={stockMutations?.data ?? []} />
                            <Pagination links={stockMutations?.links} meta={stockMutations} />
                        </>
                    )}
                </div>

                <ExportModal
                    isOpen={state.isExportModalOpen} onClose={() => state.setIsExportModalOpen(false)}
                    selectedReportType={state.selectedReportType} setSelectedReportType={state.setSelectedReportType}
                    startDate={state.startDate} setStartDate={state.setStartDate}
                    endDate={state.endDate} setEndDate={state.setEndDate} selectedMedicineId={state.selectedMedicineId}
                    exportFormat={state.exportFormat} setExportFormat={state.setExportFormat}
                    handleExecuteExport={state.handleExecuteExport} setPresetDate={state.setPresetDate}
                />
            </div>
        </AuthenticatedLayout>
    );
}
