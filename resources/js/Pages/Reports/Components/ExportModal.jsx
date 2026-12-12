import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { CloseIcon, DocumentIcon, SpreadsheetIcon, DownloadIcon, EyeIcon } from '@/Components/Shared/Icons';
import ExcelPreviewSheet from '../Partials/ExcelPreviewSheet';

const PRESETS = [
    { id: 'hari_ini', label: 'Hari Ini' },
    { id: 'minggu_ini', label: 'Minggu' },
    { id: 'bulan_ini', label: 'Bulan' },
    { id: 'tahun_ini', label: 'Tahun' },
    { id: 'kustom', label: 'Kustom' },
];

const FORMATS = [
    { id: 'pdf', label: 'PDF / Cetak A4', sub: 'Siap cetak dokumen resmi', Icon: DocumentIcon },
    { id: 'excel', label: 'Excel (.xlsx)', sub: 'Olahan tabel pembukuan', Icon: SpreadsheetIcon },
];

const REPORT_TYPES = [
    { value: 'sales', label: 'Laporan Penjualan (Omzet & Struk)' },
    { value: 'purchase', label: 'Laporan Pembelian & Supplier' },
    { value: 'profit', label: 'Laporan Laba Rugi & HPP' },
    { value: 'mutations', label: 'Laporan Mutasi & Kartu Stok Obat' },
    { value: 'stock', label: 'Laporan Stok Kritis' },
];

export default function ExportModal({
    isOpen, onClose, selectedReportType, setSelectedReportType,
    startDate, setStartDate, endDate, setEndDate, selectedMedicineId = '',
    exportFormat, setExportFormat, handleExecuteExport, setPresetDate,
}) {
    const [activePreset, setActivePreset] = useState('bulan_ini');
    const [previewData, setPreviewData] = useState(null);
    const [isPreviewLoading, setIsPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState('');

    useEffect(() => {
        if (isOpen) setActivePreset('bulan_ini');
        setPreviewData(null);
        setPreviewError('');
    }, [isOpen]);

    useEffect(() => {
        setPreviewData(null);
        setPreviewError('');
    }, [selectedReportType, startDate, endDate, exportFormat, selectedMedicineId]);

    const handlePresetClick = (preset) => {
        setActivePreset(preset);
        if (preset !== 'kustom') setPresetDate(preset);
    };

    const handleFetchPreview = async () => {
        setIsPreviewLoading(true);
        setPreviewError('');
        try {
            const res = await axios.get(route('reports.preview'), {
                params: { type: selectedReportType, start_date: startDate, end_date: endDate, medicine_id: selectedMedicineId || undefined },
            });
            setPreviewData(res.data?.data || null);
        } catch (err) {
            setPreviewError(err.response?.data?.message || 'Gagal memuat pratinjau data laporan.');
        } finally {
            setIsPreviewLoading(false);
        }
    };

    if (!isOpen) return null;
    const isExpanded = exportFormat === 'excel' && Boolean(previewData || isPreviewLoading || previewError);

    return (
        <ModalPortal>
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                <div className={`bg-white dark:bg-[#1E272E] rounded-2xl w-[95vw] ${isExpanded ? 'max-w-4xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col transition-all duration-200`}>
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/70 dark:bg-[#151E24]/70">
                        <div>
                            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Pengaturan Ekspor</h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Pilih jenis laporan, rentang periode, dan format berkas</p>
                        </div>
                        <button type="button" onClick={onClose} title="Tutup" className="w-8 h-8 rounded-xl bg-white dark:bg-[#212E36] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer">
                            <CloseIcon className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="p-5 space-y-4">
                        <div className={`grid grid-cols-1 ${isExpanded ? 'lg:grid-cols-2' : ''} gap-4`}>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-2">Jenis Laporan</label>
                                <select value={selectedReportType} onChange={(e) => setSelectedReportType(e.target.value)} className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100 focus:ring-2 focus:ring-[#48CFA4]/30 focus:border-[#48CFA4] cursor-pointer">
                                    {REPORT_TYPES.map((rt) => <option key={rt.value} value={rt.value}>{rt.label}</option>)}
                                </select>
                            </div>

                            {selectedReportType !== 'stock' && (
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-2">Periode Data</label>
                                    <div className="grid grid-cols-5 gap-1.5">
                                        {PRESETS.map((preset) => (
                                            <button key={preset.id} type="button" onClick={() => handlePresetClick(preset.id)} className={`py-2 px-1 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer ${activePreset === preset.id ? 'border-[#48CFA4]/60 bg-[#EAF5F0] text-[#246A55] dark:bg-[#253939] dark:text-[#67E2B4] dark:border-[#30413B]' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151E24] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                                                {preset.label}
                                            </button>
                                        ))}
                                    </div>
                                    {activePreset === 'kustom' && (
                                        <div className="flex items-center gap-2 mt-2.5">
                                            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2 text-xs font-mono tabular-nums font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100 focus:ring-[#48CFA4] focus:border-[#48CFA4]" />
                                            <span className="text-slate-600 dark:text-slate-300 text-xs font-bold shrink-0">s/d</span>
                                            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-3 py-2 text-xs font-mono tabular-nums font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100 focus:ring-[#48CFA4] focus:border-[#48CFA4]" />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-2">Format Berkas</label>
                            <div className="grid grid-cols-2 gap-3">
                                {FORMATS.map(({ id, label, sub, Icon }) => {
                                    const active = exportFormat === id;
                                    return (
                                        <button key={id} type="button" onClick={() => setExportFormat(id)} className={`p-3.5 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${active ? 'border-[#48CFA4] bg-[#EAF5F0]/70 text-[#246A55] dark:bg-[#253939]/80 dark:text-[#67E2B4] dark:border-[#48CFA4]/60 shadow-sm' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#151E24] hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                                            <span className={`w-9 h-9 rounded-lg shrink-0 flex items-center justify-center border ${active ? 'bg-white/90 border-[#48CFA4]/40 text-[#246A55] dark:bg-[#151E24] dark:border-[#48CFA4]/40 dark:text-[#67E2B4]' : 'bg-white border-slate-200 text-slate-600 dark:bg-[#1E272E] dark:border-slate-700 dark:text-slate-300'}`}>
                                                <Icon className="w-5 h-5" />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-xs sm:text-sm font-bold truncate">{label}</p>
                                                <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">{sub}</p>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {exportFormat === 'excel' && (
                            <ExcelPreviewSheet preview={previewData} isLoading={isPreviewLoading} error={previewError} onClosePreview={() => { setPreviewData(null); setPreviewError(''); }} />
                        )}
                    </div>

                    <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151E24]/70 flex flex-wrap items-center justify-between gap-2.5">
                        <div>
                            {exportFormat === 'excel' && (
                                <button type="button" onClick={handleFetchPreview} disabled={isPreviewLoading} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 dark:bg-[#1E272E] dark:hover:bg-[#253139] dark:text-slate-200 dark:border-slate-700 disabled:opacity-50 transition-colors cursor-pointer">
                                    <EyeIcon className="w-4 h-4" />
                                    <span>{isPreviewLoading ? 'Memuat...' : 'Preview Data'}</span>
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-2.5 ml-auto">
                            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-[#1E272E] dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                                Batal
                            </button>
                            <button type="button" onClick={handleExecuteExport} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#48CFA4] hover:bg-[#3AB890] text-white shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] transition-colors cursor-pointer">
                                <DownloadIcon className="w-4 h-4" />
                                <span>Ekspor Berkas</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
