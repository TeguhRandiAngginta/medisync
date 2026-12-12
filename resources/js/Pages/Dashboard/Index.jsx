import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { CartIcon, ChartBarIcon, DocumentIcon } from '@/Components/Shared/Icons';
import StatsOverview from './StatsOverview';
import SalesChart from './SalesChart';
import TopProductsChart from './TopProductsChart';
import RecentTransactions from './RecentTransactions';

export default function Index({ auth, stats, chartData, topProducts, paymentDistribution, recentTransactions, currentFilter, scope }) {
    const userRole = auth?.user?.role?.slug || '';
    const isSuperadmin = userRole === 'superadmin';

    const todayFormatted = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    const handleFilterChange = (period) => {
        router.get(route('dashboard'), { period }, { preserveState: true, preserveScroll: true });
    };

    return (
        <AuthenticatedLayout header="Dashboard">
            <Head title="Dashboard" />

            <div className="space-y-6 pb-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            Ringkasan Operasional
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                            {todayFormatted} · {scope === 'own' ? 'Transaksi Sesi Kasir' : 'Seluruh Transaksi & Inventaris'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {isSuperadmin ? (
                            <Link
                                href={route('reports.index')}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm dark:bg-[#1E272E] dark:hover:bg-[#253139] dark:text-slate-200 dark:border-slate-700 transition-colors"
                            >
                                <ChartBarIcon className="w-4 h-4" />
                                <span>Laporan</span>
                            </Link>
                        ) : (
                            <Link
                                href={route('sales.history')}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm dark:bg-[#1E272E] dark:hover:bg-[#253139] dark:text-slate-200 dark:border-slate-700 transition-colors"
                            >
                                <DocumentIcon className="w-4 h-4" />
                                <span>Riwayat Struk</span>
                            </Link>
                        )}

                        <Link
                            href={route('pos.index')}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#48CFA4] hover:bg-[#3AB890] text-white shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] transition-colors"
                        >
                            <CartIcon className="w-4 h-4" />
                            <span>Kasir POS</span>
                        </Link>
                    </div>
                </div>

                <StatsOverview stats={stats} userRole={userRole} />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <SalesChart chartData={chartData} currentFilter={currentFilter} onFilterChange={handleFilterChange} />
                    <TopProductsChart topProducts={topProducts} />
                </div>

                <RecentTransactions recentTransactions={recentTransactions} paymentDistribution={paymentDistribution} />
            </div>
        </AuthenticatedLayout>
    );
}
