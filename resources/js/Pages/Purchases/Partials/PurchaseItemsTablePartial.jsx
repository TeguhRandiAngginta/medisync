import React from 'react';
import InputError from '@/Components/InputError';
import { PlusIcon, DocumentIcon } from '@/Components/Shared/Icons';
import PurchaseItemRowPartial from './PurchaseItemRowPartial';

const PRIMARY_BTN = 'px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-[#48CFA4] text-white hover:bg-[#3bb890] shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] whitespace-nowrap cursor-pointer';

export default function PurchaseItemsTablePartial({
    data,
    setData,
    errors,
    medicineList,
    onAddItem,
    onRequestRemoveItem,
    onRequestCancel,
    onItemChange,
    onOpenQuickAddMedicineModal,
    onGenerateAutoNotes,
    formatRupiah,
    processing,
}) {
    return (
        <div className="bg-white dark:bg-[#1E272E] p-5 sm:p-7 rounded-3xl shadow-sm border border-slate-200/80 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5 pb-4 border-b border-slate-200/80 dark:border-slate-800">
                <div>
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="w-2 h-5 bg-[#F6A84B] rounded-full" />
                        Rincian Item Obat Masuk
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        Pastikan nomor batch dan tanggal kedaluwarsa minimal 6 bulan ke depan sesuai kemasan fisik.
                    </p>
                </div>
                <button type="button" onClick={onAddItem} className={PRIMARY_BTN}>
                    <PlusIcon className="w-4 h-4" />
                    <span>Tambah Baris</span>
                </button>
            </div>

            <div className="overflow-x-auto pb-2">
                <table className="block lg:table w-full text-sm text-left lg:min-w-[940px]">
                    <thead className="hidden lg:table-header-group text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#151E24]">
                        <tr>
                            <th className="px-3 py-3 rounded-l-xl w-[26%]">Obat Master</th>
                            <th className="px-3 py-3 w-[15%] whitespace-nowrap">No. Batch Pabrik</th>
                            <th className="px-3 py-3 w-[15%] whitespace-nowrap">Kedaluwarsa</th>
                            <th className="px-3 py-3 w-[20%] whitespace-nowrap">Jumlah &amp; Satuan</th>
                            <th className="px-3 py-3 w-[13%] whitespace-nowrap">Harga Beli</th>
                            <th className="px-3 py-3 w-[9%] text-right whitespace-nowrap">Subtotal</th>
                            <th className="px-2 py-3 rounded-r-xl text-center w-12 whitespace-nowrap">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="block lg:table-row-group space-y-4 lg:space-y-0 lg:divide-y lg:divide-slate-100 dark:lg:divide-slate-800/70">
                        {data.items.map((item, index) => (
                            <PurchaseItemRowPartial
                                key={index}
                                item={item}
                                index={index}
                                totalRows={data.items.length}
                                errors={errors}
                                medicineList={medicineList}
                                onItemChange={onItemChange}
                                onRequestRemoveItem={onRequestRemoveItem}
                                onOpenQuickAddMedicineModal={onOpenQuickAddMedicineModal}
                                formatRupiah={formatRupiah}
                            />
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-6 flex flex-col lg:flex-row justify-between lg:items-end border-t border-slate-200/80 dark:border-slate-800 pt-6 gap-6">
                <div className="w-full lg:w-1/2">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Catatan Penerimaan Faktur</label>
                        <div className="flex items-center gap-2">
                            <button type="button" onClick={onGenerateAutoNotes} className="px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 bg-[#EAF5F0] text-[#246A55] dark:bg-[#253939] dark:text-[#67E2B4] cursor-pointer">
                                <DocumentIcon className="w-3.5 h-3.5" />
                                <span>Susun Ringkasan</span>
                            </button>
                            {data.notes && (
                                <button type="button" onClick={() => setData('notes', '')} className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-bold cursor-pointer">
                                    Kosongkan
                                </button>
                            )}
                        </div>
                    </div>
                    <textarea
                        value={data.notes}
                        onChange={(e) => setData('notes', e.target.value)}
                        rows="3"
                        className="w-full px-4 py-2.5 bg-slate-50/70 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 rounded-2xl focus:border-[#48CFA4] text-slate-900 dark:text-slate-100 text-xs"
                        placeholder="Catatan kondisi fisik barang atau keterangan tambahan..."
                    />
                    <InputError message={errors.notes} className="mt-1" />
                </div>

                <div className="text-right w-full lg:w-auto bg-slate-50 dark:bg-[#151E24] p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Total Nilai Faktur</p>
                    <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-5 font-mono tabular-nums">
                        {formatRupiah(data.total_amount)}
                    </h2>
                    <div className="flex justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={onRequestCancel}
                            className="px-5 py-2.5 bg-white dark:bg-[#1E272E] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                            Batal
                        </button>
                        <button type="submit" disabled={processing || data.items.length === 0} className={PRIMARY_BTN}>
                            <span>{processing ? 'Menyimpan...' : 'Simpan BPB'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
