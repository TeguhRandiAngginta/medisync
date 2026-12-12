import React, { useState, useEffect } from 'react';
import DashboardAlertPanels from './Partials/DashboardAlertPanels';

function useCountUp(endValue = 0, duration = 800) {
    const [value, setValue] = useState(0);
    useEffect(() => {
        let startTimestamp = null;
        const target = Number(endValue) || 0;
        if (target === 0) { setValue(0); return; }
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            setValue(Math.floor(progress * target));
            if (progress < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
    }, [endValue, duration]);
    return value;
}

const formatRupiah = (number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number || 0);

export default function StatsOverview({ stats, userRole }) {
    const animatedRevenue = useCountUp(stats?.todayRevenue || 0, 900);
    const animatedTransactions = useCountUp(stats?.todayTransactions || 0, 700);
    const animatedLowStock = useCountUp(stats?.lowStockCount || 0, 600);
    const expiringCount = stats?.expiringBatches?.length || 0;
    const riskValue = Number(stats?.expiringRiskValue || 0);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">Omzet Hari Ini</span>
                    <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-[#246A55] dark:text-[#67E2B4] mb-1">
                        {formatRupiah(animatedRevenue)}
                    </div>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Akumulasi penjualan POS hari ini</span>
                </div>

                <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">Total Transaksi</span>
                    <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mb-1">
                        {animatedTransactions} <span className="text-xs sm:text-sm font-sans text-slate-600 dark:text-slate-300 font-semibold">struk</span>
                    </div>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Katalog aktif: {stats?.activeMedicines || 0} item</span>
                </div>

                <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">Peringatan Stok</span>
                    <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 mb-1">
                        {animatedLowStock} <span className="text-xs sm:text-sm font-sans text-slate-600 dark:text-slate-300 font-semibold">item</span>
                    </div>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Pada atau di bawah stok minimum</span>
                </div>

                <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">Kritis ED (&lt; 90 Hari)</span>
                    <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-rose-600 dark:text-rose-400 mb-1">
                        {expiringCount} <span className="text-xs sm:text-sm font-sans text-slate-600 dark:text-slate-300 font-semibold">batch</span>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-medium text-slate-600 dark:text-slate-300">
                        Nilai HPP: {formatRupiah(riskValue)}
                    </span>
                </div>
            </div>

            <DashboardAlertPanels stats={stats} userRole={userRole} />
        </div>
    );
}
