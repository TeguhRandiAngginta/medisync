import React from 'react';
import { CloseIcon } from '@/Components/Shared/Icons';

export default function CartSidebar({
    cart,
    removeFromCart,
    updateQuantity,
    subtotal,
    payments,
    setPayments,
    totalPaid,
    changeAmount,
    handleProceedCheckout,
    isProcessing,
    formatRupiah,
}) {
    return (
        <div className="w-full lg:w-[400px] xl:w-[430px] shrink-0 flex flex-col bg-white dark:bg-[#1E272E] rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800 overflow-hidden">
            <div className="p-4 bg-slate-50 dark:bg-[#151E24] border-b border-slate-200/80 dark:border-slate-800 flex justify-between items-center">
                <h3 className="font-bold text-slate-900 dark:text-white">Keranjang Kasir</h3>
                <span className="bg-[#48CFA4] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B] text-xs font-mono tabular-nums font-bold px-2.5 py-1 rounded-lg">
                    {cart.length} Item
                </span>
            </div>

            <div className="flex-1 min-h-[180px] overflow-y-auto p-4 custom-scrollbar">
                {cart.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-600 dark:text-slate-300 py-8">
                        <span className="text-xs font-semibold">Keranjang masih kosong</span>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {cart.map((item) => (
                            <div key={item.medicine_id} className="flex flex-col p-3 border border-slate-200/80 dark:border-slate-700/80 rounded-xl bg-slate-50/40 dark:bg-[#151E24]/50">
                                <div className="flex justify-between items-start gap-2 mb-2">
                                    <div className="flex flex-col min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="font-bold text-sm text-slate-900 dark:text-white">{item.name}</span>
                                            {item.requires_prescription && (
                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30">
                                                    Wajib Resep
                                                </span>
                                            )}
                                        </div>
                                        {item.signa && <span className="text-[11px] text-[#246A55] dark:text-[#67E2B4] font-semibold">Signa: {item.signa}</span>}
                                        <span className="text-[11px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">Maks. stok: {item.max_stock} {item.base_unit || ''}</span>
                                    </div>
                                    <button type="button" onClick={() => removeFromCart(item.medicine_id)} title="Hapus dari Keranjang" className="p-1 text-rose-500 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 cursor-pointer shrink-0">
                                        <CloseIcon className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-slate-700 dark:text-slate-200 font-mono tabular-nums font-bold">{formatRupiah(item.price)}</span>
                                    <div className="flex items-center gap-2 bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 p-1 rounded-lg">
                                        <button type="button" onClick={() => updateQuantity(item.medicine_id, item.quantity - 1)} className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-white font-bold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center text-xs">-</button>
                                        <span className="text-xs font-mono tabular-nums font-bold w-6 text-center text-slate-900 dark:text-white">{item.quantity}</span>
                                        <button type="button" onClick={() => updateQuantity(item.medicine_id, item.quantity + 1)} disabled={item.quantity >= item.max_stock} className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-white font-bold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center text-xs disabled:opacity-30 disabled:cursor-not-allowed">+</button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="p-4 bg-slate-50 dark:bg-[#151E24] border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="flex justify-between items-center text-sm font-bold border-b border-slate-200 dark:border-slate-700 pb-2">
                    <span className="text-slate-800 dark:text-slate-100">Total Tagihan</span>
                    <span className="text-xl text-[#246A55] dark:text-[#67E2B4] font-mono tabular-nums">{formatRupiah(subtotal)}</span>
                </div>

                <div className="space-y-2">
                    {[
                        { key: 'cash', label: 'Tunai' },
                        { key: 'qris', label: 'QRIS' },
                        { key: 'transfer', label: 'Transfer' },
                    ].map(({ key, label }) => (
                        <div key={key} className="flex items-center justify-between gap-2">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 w-16">{label}</label>
                            <input
                                type="number" min="0" value={payments[key] || ''} placeholder="0"
                                onChange={(e) => setPayments({ ...payments, [key]: Number(e.target.value) })}
                                className="w-full px-3 py-1.5 bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 rounded-xl font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-white focus:ring-[#48CFA4] focus:border-[#48CFA4]"
                            />
                        </div>
                    ))}
                </div>

                <div className="flex justify-between items-center text-sm pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span className="font-bold text-slate-800 dark:text-slate-100">Total Dibayar</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">{formatRupiah(totalPaid)}</span>
                </div>

                {totalPaid > 0 && (
                    <div className="flex justify-between items-center text-sm">
                        <span className="font-bold text-slate-700 dark:text-slate-300">{changeAmount < 0 ? 'Kurang Bayar' : 'Kembalian'}</span>
                        <span className={`font-mono tabular-nums font-bold ${changeAmount < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[#246A55] dark:text-[#67E2B4]'}`}>
                            {formatRupiah(Math.abs(changeAmount))}
                        </span>
                    </div>
                )}

                <button
                    type="button"
                    onClick={handleProceedCheckout}
                    disabled={cart.length === 0 || changeAmount < 0 || isProcessing}
                    className="w-full py-3 font-extrabold rounded-xl bg-[#48CFA4] hover:bg-[#3AB890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
                >
                    {isProcessing ? 'Memproses...' : 'Proses Pembayaran'}
                </button>
            </div>
        </div>
    );
}
