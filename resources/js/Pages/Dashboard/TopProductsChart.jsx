import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const COLORS = ['#48CFA4', '#38BDF8', '#34D399', '#94A3B8'];

export default function TopProductsChart({ topProducts = [] }) {
    return (
        <div className="bg-white dark:bg-[#1E272E] p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">Produk Terlaris</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">Berdasarkan volume unit terjual</p>

            {topProducts.length > 0 ? (
                <>
                    <div className="flex-1 min-h-[190px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={topProducts} cx="50%" cy="50%" innerRadius={56} outerRadius={76} paddingAngle={4} dataKey="value" animationDuration={900}>
                                    {topProducts.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(val) => [`${val} unit`, 'Terjual']}
                                    contentStyle={{
                                        borderRadius: '10px',
                                        border: '1px solid rgba(148, 163, 184, 0.3)',
                                        backgroundColor: '#1E272E',
                                        color: '#F8FAFC',
                                        fontSize: '12px',
                                    }}
                                    itemStyle={{ color: '#67E2B4', fontWeight: 700 }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2 mt-3">
                        {topProducts.map((item, index) => (
                            <div key={index} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#151E24] text-xs text-slate-700 dark:text-slate-200 font-medium" title={item.name}>
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                                    <span className="truncate">{item.name}</span>
                                </div>
                                <span className="font-mono tabular-nums font-bold shrink-0">{item.value}</span>
                            </div>
                        ))}
                    </div>
                </>
            ) : (
                <div className="flex-1 min-h-[190px] flex items-center justify-center text-slate-600 dark:text-slate-300 text-xs text-center">
                    Belum ada data produk terjual.
                </div>
            )}
        </div>
    );
}
