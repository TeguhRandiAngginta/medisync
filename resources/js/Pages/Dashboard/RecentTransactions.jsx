import React from 'react';
import { Link } from '@inertiajs/react';

const formatRupiah = (number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number || 0);

const PAYMENT_CHANNELS = [
    { key: 'QRIS', label: 'QRIS', barClass: 'bg-[#48CFA4]' },
    { key: 'CASH', label: 'Tunai (Cash)', barClass: 'bg-sky-400' },
    { key: 'TRANSFER', label: 'Transfer Bank', barClass: 'bg-emerald-400' },
];

export default function RecentTransactions({ recentTransactions = [], paymentDistribution }) {
    const getPaymentPercentage = (methodKey) => {
        if (!paymentDistribution) return 0;
        if (paymentDistribution[methodKey]?.percentage !== undefined) {
            return paymentDistribution[methodKey].percentage;
        }
        const foundKey = Object.keys(paymentDistribution).find((k) => k.toUpperCase().includes(methodKey.toUpperCase()));
        return foundKey ? paymentDistribution[foundKey].percentage : 0;
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-[#1E272E] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="p-5 sm:p-6 border-b border-slate-200/80 dark:border-slate-800 flex justify-between items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Transaksi Terbaru</h3>
                    <Link href={route('sales.history')} className="text-xs font-bold text-[#246A55] dark:text-[#67E2B4] hover:underline whitespace-nowrap">
                        Lihat Semua
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 dark:bg-[#151E24] text-slate-600 dark:text-slate-300 text-xs uppercase font-bold border-b border-slate-200/80 dark:border-slate-800">
                            <tr>
                                <th className="px-5 py-3.5 whitespace-nowrap">Invoice</th>
                                <th className="px-5 py-3.5 whitespace-nowrap">Metode</th>
                                <th className="px-5 py-3.5 whitespace-nowrap">Kasir</th>
                                <th className="px-5 py-3.5 text-right whitespace-nowrap">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {recentTransactions.length > 0 ? recentTransactions.map((tx) => (
                                <tr key={tx.id} className="hover:bg-slate-50/80 dark:hover:bg-[#151E24]/80 transition-colors">
                                    <td className="px-5 py-3.5 font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                        {tx.invoice_number}
                                    </td>
                                    <td className="px-5 py-3.5 whitespace-nowrap">
                                        <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
                                            {tx.payment_method}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{tx.user?.name || '-'}</td>
                                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                        {formatRupiah(tx.total_amount)}
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="4" className="px-5 py-8 text-center text-xs text-slate-600 dark:text-slate-300">
                                        Belum ada transaksi selesai.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-white dark:bg-[#1E272E] p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-5">Distribusi Pembayaran</h3>
                <div className="space-y-4">
                    {PAYMENT_CHANNELS.map((ch) => {
                        const pct = getPaymentPercentage(ch.key);
                        return (
                            <div key={ch.key}>
                                <div className="flex justify-between text-xs font-bold mb-1.5">
                                    <span className="text-slate-600 dark:text-slate-300">{ch.label}</span>
                                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{pct}%</span>
                                </div>
                                <div className="w-full bg-slate-100 dark:bg-[#151E24] rounded-full h-2">
                                    <div className={`${ch.barClass} h-2 rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
