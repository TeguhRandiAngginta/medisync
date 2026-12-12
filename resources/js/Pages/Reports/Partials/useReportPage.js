import { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import axios from 'axios';

const formatLocalYmd = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export default function useReportPage({ filters, currentDate }) {
    const [startDate, setStartDate] = useState(filters?.start_date || currentDate || '');
    const [endDate, setEndDate] = useState(filters?.end_date || currentDate || '');
    const [selectedMedicineId, setSelectedMedicineId] = useState(filters?.medicine_id || '');
    const [activeView, setActiveView] = useState('table');
    const [selectedDate, setSelectedDateState] = useState(null);
    const [isDayLoading, setIsDayLoading] = useState(false);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [exportFormat, setExportFormat] = useState('pdf');
    const [selectedReportType, setSelectedReportType] = useState('sales');
    const [notification, setNotification] = useState(null);
    const [aiInsight, setAiInsight] = useState(null);
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [aiError, setAiError] = useState('');

    useEffect(() => {
        if (filters?.start_date) setStartDate(filters.start_date);
        if (filters?.end_date) setEndDate(filters.end_date);
    }, [filters?.start_date, filters?.end_date]);

    const showNotify = (msg) => {
        setNotification(msg);
        setTimeout(() => setNotification(null), 3000);
    };

    const setSelectedDate = (date) => {
        setSelectedDateState(date);
        setIsDayLoading(Boolean(date));
        router.get(route('reports.index'), { ...filters, ...(date ? { day: date } : {}) }, {
            only: ['daySales'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onFinish: () => setIsDayLoading(false),
        });
    };

    const handleFilter = (period = 'custom') => {
        let params = { period };
        if (period === 'daily') {
            const d = formatLocalYmd(new Date());
            setStartDate(d);
            setEndDate(d);
            params = { ...params, start_date: d, end_date: d };
        } else if (period === 'custom') {
            params = { ...params, start_date: startDate, end_date: endDate, medicine_id: selectedMedicineId };
        }
        router.get(route('reports.index'), params, { preserveState: true });
    };

    const setPresetDate = (preset) => {
        const today = new Date();
        if (preset === 'hari_ini') {
            const d = formatLocalYmd(today);
            setStartDate(d);
            setEndDate(d);
        } else if (preset === 'minggu_ini') {
            const day = today.getDay() || 7;
            const first = new Date(today);
            first.setDate(today.getDate() - day + 1);
            const last = new Date(first);
            last.setDate(first.getDate() + 6);
            setStartDate(formatLocalYmd(first));
            setEndDate(formatLocalYmd(last));
        } else if (preset === 'bulan_ini') {
            setStartDate(formatLocalYmd(new Date(today.getFullYear(), today.getMonth(), 1)));
            setEndDate(formatLocalYmd(new Date(today.getFullYear(), today.getMonth() + 1, 0)));
        } else if (preset === 'tahun_ini') {
            setStartDate(formatLocalYmd(new Date(today.getFullYear(), 0, 1)));
            setEndDate(formatLocalYmd(new Date(today.getFullYear(), 11, 31)));
        }
    };

    const handleExecuteExport = () => {
        setIsExportModalOpen(false);
        const exportUrl = route('reports.export', {
            type: selectedReportType,
            format: exportFormat,
            start_date: startDate,
            end_date: endDate,
            medicine_id: selectedMedicineId,
        });

        if (exportFormat === 'pdf') {
            showNotify(`Menyiapkan dokumen PDF laporan ${selectedReportType.toUpperCase()}...`);
            document.getElementById('print-iframe')?.remove();
            const iframe = document.createElement('iframe');
            iframe.id = 'print-iframe';
            iframe.style.display = 'none';
            iframe.src = exportUrl;
            document.body.appendChild(iframe);
        } else {
            showNotify(`Mengunduh berkas Excel laporan ${selectedReportType.toUpperCase()}...`);
            window.location.href = exportUrl;
        }
    };

    const runAiInsight = async () => {
        setIsAiLoading(true);
        setAiError('');
        try {
            const res = await axios.post(route('reports.ai-insight'), {
                start_date: startDate,
                end_date: endDate,
            });
            setAiInsight(res.data?.data || null);
        } catch (err) {
            setAiInsight(null);
            setAiError(err.response?.data?.message || 'Gagal menjalankan Analisis AI laporan.');
        } finally {
            setIsAiLoading(false);
        }
    };

    const clearAiInsight = () => { setAiInsight(null); setAiError(''); };

    return {
        startDate, setStartDate, endDate, setEndDate, selectedMedicineId, setSelectedMedicineId,
        activeView, setActiveView, selectedDate, setSelectedDate, isDayLoading,
        isExportModalOpen, setIsExportModalOpen, exportFormat, setExportFormat,
        selectedReportType, setSelectedReportType, notification,
        aiInsight, isAiLoading, aiError, runAiInsight, clearAiInsight,
        handleFilter, setPresetDate, handleExecuteExport,
    };
}
