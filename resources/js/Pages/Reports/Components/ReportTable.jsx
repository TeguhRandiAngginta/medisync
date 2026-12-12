import React from 'react';

export default function ReportTable({ salesList = [], formatRupiah }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-[#151E24] text-slate-600 dark:text-slate-300 text-xs uppercase font-bold border-b border-slate-200/80 dark:border-slate-800">
                    <tr>
                        <th className="px-5 py-3.5 whitespace-nowrap">Waktu</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Invoice</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Kasir</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Metode</th>
                        <th className="px-5 py-3.5 text-right whitespace-nowrap">Total</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {salesList.length > 0 ? salesList.map((sale) => (
                        <tr key={sale.id} className="hover:bg-slate-50/80 dark:hover:bg-[#151E24]/80 transition-colors">
                            <td className="px-5 py-3.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                {sale.sale_date}
                            </td>
                            <td className="px-5 py-3.5 font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {sale.invoice_number}
                            </td>
                            <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200 font-medium whitespace-nowrap">
                                {sale.user?.name || '-'}
                            </td>
                            <td className="px-5 py-3.5 whitespace-nowrap">
                                <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
                                    {sale.payment_method}
                                </span>
                            </td>
                            <td className="px-5 py-3.5 text-right font-mono tabular-nums font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                                {formatRupiah(sale.total_amount)}
                            </td>
                        </tr>
                    )) : (
                        <tr>
                            <td colSpan="5" className="px-5 py-10 text-center text-xs text-slate-600 dark:text-slate-300 font-medium">
                                Tidak ada data transaksi pada periode ini.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
