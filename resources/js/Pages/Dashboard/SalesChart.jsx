import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartBarIcon } from '@/Components/Shared/Icons';

const formatRupiah = (number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number || 0);

function formatCompactAxis(value) {
    const n = Number(value) || 0;
    if (n === 0) return 'Rp0';
    if (n >= 1000000) return `Rp${Number((n / 1000000).toFixed(1))}jt`;
    if (n >= 1000) return `Rp${Math.round(n / 1000)}rb`;
    return `Rp${Math.round(n)}`;
}

const ZERO_AXIS_TICKS = [0, 250000, 500000, 750000, 1000000];
const PERIOD_LABELS = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan', yearly: 'Tahunan' };

export default function SalesChart({ chartData = [], currentFilter, onFilterChange }) {
    const maxTotal = Math.max(0, ...chartData.map((d) => Number(d?.total) || 0));
    const hasRevenue = maxTotal > 0;
    const yDomain = !hasRevenue ? [0, 1000000] : (maxTotal < 10000 ? [0, 10000] : [0, 'auto']);

    return (
        <div className="lg:col-span-2 bg-white dark:bg-[#1E272E] p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
                <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Tren Penjualan</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">Pergerakan omzet berdasarkan rentang waktu</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {Object.entries(PERIOD_LABELS).map(([period, label]) => {
                        const isActive = currentFilter === period || (!currentFilter && period === 'daily');
                        return (
                            <button
                                key={period}
                                type="button"
                                onClick={() => onFilterChange(period)}
                                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                                    isActive
                                        ? 'bg-[#EAF5F0] text-[#246A55] border border-[#48CFA4]/40 dark:bg-[#253939] dark:text-[#67E2B4] dark:border-[#30413B]'
                                        : 'bg-slate-50 dark:bg-[#151E24] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="relative h-72 w-full">
                {!hasRevenue && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none px-4">
                        <div className="px-4 py-2.5 rounded-xl bg-white/95 dark:bg-[#151E24]/95 border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-2.5">
                            <ChartBarIcon className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                Belum ada omzet tercatat pada periode ini (Rp0)
                            </span>
                        </div>
                    </div>
                )}

                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 6, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#48CFA4" stopOpacity={0.28} />
                                <stop offset="95%" stopColor="#48CFA4" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94A3B8" strokeOpacity={0.22} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                        <YAxis
                            domain={yDomain}
                            ticks={!hasRevenue ? ZERO_AXIS_TICKS : undefined}
                            allowDecimals={false}
                            axisLine={false}
                            tickLine={false}
                            width={62}
                            tick={{ fontSize: 11, fill: '#64748B' }}
                            tickFormatter={formatCompactAxis}
                        />
                        <Tooltip
                            formatter={(value) => [formatRupiah(value), 'Omzet']}
                            contentStyle={{
                                borderRadius: '12px',
                                border: '1px solid rgba(148, 163, 184, 0.3)',
                                backgroundColor: '#1E272E',
                                color: '#F8FAFC',
                                fontSize: '12px',
                            }}
                            itemStyle={{ color: '#67E2B4', fontWeight: 700 }}
                        />
                        <Area
                            type="monotone"
                            dataKey="total"
                            stroke="#48CFA4"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill="url(#colorTotal)"
                            animationDuration={900}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
