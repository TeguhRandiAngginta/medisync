import React from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import { CloseIcon, PrintIcon } from '@/Components/Shared/Icons';

export function PurchaseDetailModal({ purchase, onClose, formatRupiah }) {
    if (!purchase) return null;

    return (
        <ModalPortal onClose={onClose} zClass="z-[60]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] rounded-3xl max-w-2xl w-[95vw] p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-start border-b border-gray-100 dark:border-gray-800 pb-3 gap-3">
                    <div>
                        <span className="px-2.5 py-1 bg-[#EAF5F0] dark:bg-[#253939] text-[#246A55] dark:text-[#67E2B4] rounded-lg text-[11px] font-bold">
                            Rincian Item Pembelian
                        </span>
                        <h3 className="font-extrabold text-gray-800 dark:text-gray-100 text-base sm:text-lg mt-1.5 font-mono tabular-nums whitespace-nowrap">
                            {purchase.invoice_number}
                        </h3>
                        <p className="text-xs text-gray-400">Supplier: {purchase.supplier?.name || '-'}</p>
                    </div>
                    <button type="button" onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl cursor-pointer">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </div>

                <div className="max-h-64 overflow-x-auto overflow-y-auto custom-scrollbar rounded-xl border border-gray-100 dark:border-gray-800">
                    <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-gray-50 dark:bg-[#151E24] text-gray-500 font-bold uppercase">
                            <tr>
                                <th className="p-3">Nama Obat</th>
                                <th className="p-3 whitespace-nowrap">No. Batch</th>
                                <th className="p-3 whitespace-nowrap">Kedaluwarsa</th>
                                <th className="p-3 text-center whitespace-nowrap">Qty</th>
                                <th className="p-3 text-right whitespace-nowrap">Harga Beli</th>
                                <th className="p-3 text-right whitespace-nowrap">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                            {purchase.details?.length ? purchase.details.map((d) => (
                                <tr key={d.id}>
                                    <td className="p-3 font-bold text-gray-800 dark:text-gray-200 min-w-[140px]">{d.medicine?.name || 'Obat Dihapus'}</td>
                                    <td className="p-3 font-mono tabular-nums text-[#48CFA4] whitespace-nowrap">{d.batch_number}</td>
                                    <td className="p-3 font-mono tabular-nums whitespace-nowrap">{d.expired_date}</td>
                                    <td className="p-3 text-center font-mono tabular-nums font-bold whitespace-nowrap">{d.quantity}</td>
                                    <td className="p-3 text-right font-mono tabular-nums whitespace-nowrap">{formatRupiah(d.purchase_price)}</td>
                                    <td className="p-3 text-right font-mono tabular-nums font-bold text-[#246A55] dark:text-[#67E2B4] whitespace-nowrap">{formatRupiah(d.subtotal)}</td>
                                </tr>
                            )) : (
                                <tr><td colSpan="6" className="p-4 text-center text-gray-400">Tidak ada rincian item obat.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex justify-between items-center border-t border-slate-200 dark:border-slate-800 pt-3">
                    <span className="text-xs text-slate-600 dark:text-slate-300 font-bold">Total Pembelian</span>
                    <span className="text-base sm:text-lg font-mono tabular-nums font-black text-[#246A55] dark:text-[#67E2B4]">{formatRupiah(purchase.total_amount)}</span>
                </div>
            </div>
        </ModalPortal>
    );
}

export function PurchasePrintModal({ purchase, onClose }) {
    if (!purchase) return null;

    return (
        <ModalPortal onClose={onClose} zClass="z-[60]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] p-5 sm:p-6 rounded-3xl shadow-2xl max-w-4xl w-[95vw] border border-slate-200 dark:border-slate-700 flex flex-col">
                <div className="flex justify-between items-center pb-3 mb-3 border-b border-gray-100 dark:border-gray-800">
                    <div>
                        <span className="px-2.5 py-1 bg-[#EAF5F0] dark:bg-[#253939] text-[#246A55] dark:text-[#67E2B4] rounded-lg text-[11px] font-bold">Pratinjau BPB</span>
                        <h3 className="text-base sm:text-lg font-black text-gray-800 dark:text-gray-100 mt-1 font-mono tabular-nums">{purchase.invoice_number}</h3>
                    </div>
                    <button type="button" onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl cursor-pointer">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </div>

                <div className="w-full h-[60vh] bg-gray-100 dark:bg-[#151E24] rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
                    <iframe id="pdf-print-iframe" src={route('purchases.print', purchase.id)} className="w-full h-full border-0" title="Pratinjau PDF BPB" />
                </div>

                <div className="flex flex-wrap justify-between items-center gap-3 pt-4 mt-3 border-t border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">No. Sistem: <span className="font-bold">{purchase.internal_receipt_number}</span></p>
                    <div className="flex gap-2.5">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer">Tutup</button>
                        <button type="button" onClick={() => document.getElementById('pdf-print-iframe')?.contentWindow?.print()} className="px-5 py-2 bg-[#48CFA4] hover:bg-[#3bb890] text-white dark:bg-[#253939] dark:text-[#67E2B4] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                            <PrintIcon className="w-4 h-4" /><span>Cetak BPB</span>
                        </button>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
