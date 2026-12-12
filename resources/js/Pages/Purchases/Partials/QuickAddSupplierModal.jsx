import React from 'react';
import ModalPortal from '@/Components/Shared/ModalPortal';
import PhoneInput from '@/Components/PhoneInput';
import { CloseIcon } from '@/Components/Shared/Icons';

const OPT_CLS = 'bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100';

export default function QuickAddSupplierModal({
    isOpen,
    onClose,
    form,
    setForm,
    supplierTypes = [],
    onSubmit,
    isSaving,
}) {
    if (!isOpen) return null;

    const handleTypeChange = (e) => {
        const typeId = e.target.value;
        const selected = supplierTypes.find((t) => String(t.id) === String(typeId));
        const rnd = Math.floor(100 + Math.random() * 900);
        setForm((prev) => ({
            ...prev,
            supplier_type_id: typeId,
            code: selected ? `${selected.prefix_code}-${rnd}` : prev.code,
        }));
    };

    const inputCls = 'w-full px-3.5 py-2.5 bg-white dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:border-[#48CFA4]';

    return (
        <ModalPortal onClose={!isSaving ? onClose : undefined} zClass="z-[70]" padding="p-4">
            <div className="my-auto bg-white dark:bg-[#1E272E] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 max-w-2xl w-full">
                <div className="flex justify-between items-start mb-5 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Tambah Pemasok / PBF Baru</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">Daftarkan perusahaan pemasok tanpa meninggalkan halaman faktur.</p>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white cursor-pointer">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Tipe Pemasok *</label>
                            <select value={form.supplier_type_id} onChange={handleTypeChange} required className={inputCls}>
                                <option value="" className={OPT_CLS}>-- Pilih Tipe --</option>
                                {supplierTypes.map((t) => <option key={t.id} value={t.id} className={OPT_CLS}>{t.name} ({t.prefix_code})</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Kode Pemasok *</label>
                            <input type="text" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required className={`${inputCls} font-mono font-bold uppercase text-[#246A55] dark:text-[#67E2B4]`} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Nama Perusahaan *</label>
                            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className={inputCls} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Kontak Person</label>
                            <input type="text" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className={inputCls} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Nomor Telepon</label>
                            <PhoneInput value={form.phone} onChange={(val) => setForm({ ...form, phone: val })} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Email</label>
                            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Alamat Lengkap</label>
                            <textarea rows="2" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer">
                            Batal
                        </button>
                        <button type="submit" disabled={isSaving} className="px-5 py-2 bg-[#48CFA4] hover:bg-[#3bb890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:border dark:border-[#30413B] rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer">
                            {isSaving ? 'Menyimpan...' : 'Simpan Pemasok'}
                        </button>
                    </div>
                </form>
            </div>
        </ModalPortal>
    );
}
