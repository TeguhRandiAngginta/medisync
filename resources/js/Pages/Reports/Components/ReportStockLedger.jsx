import React from 'react';

const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export default function ReportStockLedger({ stockMutations = [] }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-600 dark:text-slate-300 uppercase font-bold bg-slate-50 dark:bg-[#151E24] border-b border-slate-200/80 dark:border-slate-800">
                    <tr>
                        <th className="px-5 py-3.5 whitespace-nowrap">Waktu Transaksi</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Nama Obat &amp; SKU</th>
                        <th className="px-5 py-3.5 text-center whitespace-nowrap">Mutasi</th>
                        <th className="px-5 py-3.5 text-right whitespace-nowrap">Jumlah</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">No. Referensi</th>
                        <th className="px-5 py-3.5">Keterangan Sumber</th>
                        <th className="px-5 py-3.5 text-right whitespace-nowrap">Saldo Stok</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                    {stockMutations.length > 0 ? (
                        stockMutations.map((item, index) => {
                            const isIn = item.type === 'IN';
                            return (
                                <tr key={index} className="hover:bg-slate-50/80 dark:hover:bg-[#151E24]/80 transition-colors">
                                    <td className="px-5 py-3.5 whitespace-nowrap text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                        {formatDateTime(item.date)}
                                    </td>
                                    <td className="px-5 py-3.5 whitespace-nowrap">
                                        <div className="font-bold text-slate-900 dark:text-white">{item.medicine_name}</div>
                                        <div className="text-xs font-mono text-slate-600 dark:text-slate-300">{item.sku}</div>
                                    </td>
                                    <td className="px-5 py-3.5 text-center whitespace-nowrap">
                                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-block ${
                                            isIn
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                                                : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                                        }`}>
                                            {isIn ? 'Masuk' : 'Keluar'}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-bold text-sm whitespace-nowrap">
                                        <span className={isIn ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}>
                                            {isIn ? `+${item.quantity}` : `-${item.quantity}`}
                                        </span>
                                        <span className="text-xs font-sans text-slate-600 dark:text-slate-300 ml-1 font-normal">{item.uom}</span>
                                    </td>
                                    <td className="px-5 py-3.5 font-mono tabular-nums text-xs font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                        {item.reference}
                                    </td>
                                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300 min-w-[200px]">
                                        {item.description}
                                    </td>
                                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-white whitespace-nowrap">
                                        {item.balance}
                                        <span className="block text-[10px] font-sans font-normal text-slate-600 dark:text-slate-300">
                                            awal {item.balance_before}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })
                    ) : (
                        <tr>
                            <td colSpan="7" className="px-5 py-12 text-center text-xs text-slate-600 dark:text-slate-300 font-medium">
                                Belum ada riwayat mutasi stok pada periode ini.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
