import React, { useState } from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import BarcodeScannerModal from '@/Components/BarcodeScannerModal';
import { CloseIcon } from '@/Components/Shared/Icons';

const OPT_CLS = 'bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100';

export default function QuickAddMedicineModal({
    isOpen,
    onClose,
    form,
    setForm,
    categories = [],
    supplierList = [],
    racks = [],
    onSubmit,
    isSaving,
}) {
    const [scannerOpen, setScannerOpen] = useState(false);

    if (!isOpen) return null;

    const inputCls = 'w-full px-3 py-2 bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:border-[#48CFA4]';

    return (
        <>
            <ModalPortal onClose={!isSaving ? onClose : undefined} zClass="z-[70]" padding="p-3 sm:p-5">
                <div className="my-auto bg-white dark:bg-[#1E272E] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
                    <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Tambah Obat Baru ke Katalog Master</h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300">Lengkapi spesifikasi obat sesuai kemasan pabrik.</p>
                        </div>
                        <button type="button" onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white cursor-pointer">
                            <CloseIcon className="w-5 h-5" />
                        </button>
                    </div>

                    <form onSubmit={onSubmit} className="flex flex-col flex-1 overflow-hidden">
                        <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 dark:bg-[#151E24] p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Nama Obat *</label>
                                    <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Zat Aktif (Generik)</label>
                                    <input type="text" value={form.generic_name} onChange={(e) => setForm({ ...form, generic_name: e.target.value })} placeholder="Paracetamol" className={inputCls} />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">SKU</label>
                                    <input type="text" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="AUTO" className={`${inputCls} font-mono uppercase`} />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Barcode</label>
                                    <div className="flex gap-1">
                                        <input type="text" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} className={inputCls} />
                                        <button type="button" onClick={() => setScannerOpen(true)} className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E272E] text-xs font-bold text-[#246A55] dark:text-[#67E2B4] cursor-pointer">
                                            Scan
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 dark:bg-[#151E24] p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Golongan Obat *</label>
                                    <select required value={form.medicine_category_id} onChange={(e) => setForm({ ...form, medicine_category_id: e.target.value })} className={inputCls}>
                                        <option value="" className={OPT_CLS}>-- Pilih --</option>
                                        {categories.map((c) => <option key={c.id} value={c.id} className={OPT_CLS}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Pemasok Utama</label>
                                    <select value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })} className={inputCls}>
                                        <option value="" className={OPT_CLS}>-- Opsional --</option>
                                        {supplierList.map((s) => <option key={s.id} value={s.id} className={OPT_CLS}>{s.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Lokasi Rak</label>
                                    <select value={form.rack_id} onChange={(e) => setForm({ ...form, rack_id: e.target.value })} className={inputCls}>
                                        <option value="" className={OPT_CLS}>-- Opsional --</option>
                                        {racks.map((r) => <option key={r.id} value={r.id} className={OPT_CLS}>{r.code} - {r.name}</option>)}
                                    </select>
                                </div>
                                <div className="flex flex-col justify-center gap-1.5 pt-2">
                                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                                        <input type="checkbox" checked={form.requires_prescription} onChange={(e) => setForm({ ...form, requires_prescription: e.target.checked })} className="rounded text-[#48CFA4]" />
                                        Wajib Resep
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 bg-slate-50 dark:bg-[#151E24] p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Bentuk Sediaan</label>
                                    <input type="text" value={form.dosage_form} onChange={(e) => setForm({ ...form, dosage_form: e.target.value })} placeholder="Tablet" className={inputCls} />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Kekuatan Dosis</label>
                                    <input type="text" value={form.dosage_strength} onChange={(e) => setForm({ ...form, dosage_strength: e.target.value })} placeholder="500mg" className={inputCls} />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Satuan Dasar *</label>
                                    <input type="text" required value={form.base_unit} onChange={(e) => setForm({ ...form, base_unit: e.target.value })} className={inputCls} />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Harga Jual (HJA) *</label>
                                    <input type="number" min="0" required value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: e.target.value })} className={`${inputCls} font-mono font-bold`} />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">Stok Minimum *</label>
                                    <input type="number" min="0" required value={form.min_stock} onChange={(e) => setForm({ ...form, min_stock: e.target.value })} className={inputCls} />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2.5 px-6 py-3.5 bg-slate-50 dark:bg-[#151E24] border-t border-slate-200 dark:border-slate-800 shrink-0">
                            <button type="button" onClick={onClose} className="px-4 py-2 bg-white dark:bg-[#1E272E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer">
                                Batal
                            </button>
                            <button type="submit" disabled={isSaving} className="px-5 py-2 bg-[#48CFA4] hover:bg-[#3bb890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B] rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer">
                                {isSaving ? 'Menyimpan...' : 'Simpan Obat'}
                            </button>
                        </div>
                    </form>
                </div>
            </ModalPortal>

            <BarcodeScannerModal
                isOpen={scannerOpen}
                onClose={() => setScannerOpen(false)}
                onScan={(code) => { setForm((prev) => ({ ...prev, barcode: code })); setScannerOpen(false); }}
            />
        </>
    );
}
