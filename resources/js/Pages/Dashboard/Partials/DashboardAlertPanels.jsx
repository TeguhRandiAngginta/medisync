import React from 'react';
import { Link } from '@inertiajs/react';

const formatRupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

function getBatchRiskValue(batch) {
    if (typeof batch.estimated_value === 'number') return batch.estimated_value;
    const hpp = Number(batch.purchase_price || batch.medicine?.purchase_price || 0);
    return hpp * Number(batch.stock_quantity || 0);
}

function getBatchStatusMeta(daysLeft) {
    if (daysLeft < 0) {
        return {
            label: 'Kedaluwarsa',
            bar: 'border-l-rose-500',
            badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
        };
    }
    if (daysLeft <= 30) {
        return {
            label: `${daysLeft} hari`,
            bar: 'border-l-rose-500',
            badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
        };
    }
    return {
        label: `${daysLeft} hari`,
        bar: 'border-l-amber-500',
        badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    };
}

export default function DashboardAlertPanels({ stats, userRole }) {
    const expiringBatches = stats?.expiringBatches || [];
    const lowStockMedicines = stats?.lowStockMedicines || [];
    const canManageInventory = ['superadmin', 'apoteker'].includes(userRole);
    const totalRiskValue = typeof stats?.expiringRiskValue === 'number'
        ? stats.expiringRiskValue
        : expiringBatches.reduce((sum, b) => sum + getBatchRiskValue(b), 0);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                            Warning Kedaluwarsa (&lt; 90 Hari)
                        </h4>
                        {expiringBatches.length > 0 && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-mono tabular-nums font-bold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-[#151E24] dark:text-slate-200 dark:border-slate-700">
                                Risiko HPP {formatRupiah(totalRiskValue)}
                            </span>
                        )}
                    </div>
                    {canManageInventory && (
                        <Link href={route('batches.index')} className="text-xs font-bold text-[#246A55] dark:text-[#67E2B4] hover:underline whitespace-nowrap">
                            Monitoring Batch
                        </Link>
                    )}
                </div>

                {expiringBatches.length > 0 ? (
                    <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                        {expiringBatches.map((batch) => {
                            const meta = getBatchStatusMeta(Number(batch.days_left));
                            const batchValue = getBatchRiskValue(batch);
                            const unit = batch.medicine?.base_unit || 'Unit';
                            return (
                                <div key={batch.id} className={`flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/80 dark:bg-[#151E24] border border-slate-200/80 dark:border-slate-800 border-l-4 ${meta.bar}`}>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                            {batch.medicine?.name || 'Obat'}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5 text-[11px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                                            <span className="whitespace-nowrap">{batch.batch_number}</span>
                                            <span className="whitespace-nowrap">Sisa {batch.stock_quantity} {unit}</span>
                                            <span className="whitespace-nowrap font-semibold text-slate-800 dark:text-slate-200">
                                                HPP {formatRupiah(batchValue)}
                                            </span>
                                        </div>
                                    </div>
                                    <span className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap font-mono tabular-nums ${meta.badge}`}>
                                        {meta.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center py-8 text-center text-xs text-slate-600 dark:text-slate-300">
                        Tidak ada batch obat dalam rentang kedaluwarsa 90 hari ke depan.
                    </div>
                )}
            </div>

            <div className="bg-white dark:bg-[#1E272E] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Warning Stok Menipis</h4>
                    </div>
                    {canManageInventory && (
                        <Link href={route('products.index')} className="text-xs font-bold text-[#246A55] dark:text-[#67E2B4] hover:underline whitespace-nowrap">
                            Katalog Obat
                        </Link>
                    )}
                </div>

                {lowStockMedicines.length > 0 ? (
                    <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                        {lowStockMedicines.map((medicine) => (
                            <div key={medicine.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/80 dark:bg-[#151E24] border border-slate-200/80 dark:border-slate-800 border-l-4 border-l-amber-500">
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{medicine.name}</p>
                                    <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300 mt-0.5">{medicine.sku}</p>
                                </div>
                                <div className="text-right shrink-0 whitespace-nowrap font-mono tabular-nums">
                                    <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                                        {medicine.stock} {medicine.base_unit}
                                    </span>
                                    <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">Min {medicine.min_stock}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center py-8 text-center text-xs text-slate-600 dark:text-slate-300">
                        Seluruh stok obat aktif berada di atas batas minimum.
                    </div>
                )}
            </div>
        </div>
    );
}
