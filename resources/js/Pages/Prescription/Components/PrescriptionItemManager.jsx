import React, { useEffect } from 'react';
import { PlusIcon, TrashIcon, AlertTriangleIcon } from '@/Components/Shared/Icons';

export default function PrescriptionItemManager({
    medicines, data, setData, unmatchedMedicines = [],
    selectedMedicine, setSelectedMedicine, quantity, setQuantity,
    signaFreq, setSignaFreq, signaForm, setSignaForm, signaTime, setSignaTime,
    handleAddItem, handleRemoveItem,
}) {
    useEffect(() => {
        if (unmatchedMedicines.length > 0) {
            const autoNote = `[Substitusi]: Merk asli tidak terdaftar (${unmatchedMedicines.join(', ')}).`;
            if (!(data.notes || '').includes(autoNote)) {
                setData('notes', data.notes ? `${data.notes} | ${autoNote}` : autoNote);
            }
        }
    }, [unmatchedMedicines]);

    const handleItemChange = (index, field, value) => {
        const next = [...data.items];
        next[index] = { ...next[index], [field]: value };
        setData('items', next);
    };

    const selectCls = 'w-full bg-white dark:bg-[#1E272E] border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-gray-800 dark:text-gray-100 focus:border-[#48CFA4] cursor-pointer';

    return (
        <div className="bg-white dark:bg-[#1E272E] p-5 sm:p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-5">
            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
                <span className="w-2 h-4 bg-[#F6A84B] rounded-full" /> Rincian Obat &amp; Aturan Pakai
            </h3>

            {unmatchedMedicines.length > 0 && (
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 rounded-xl flex items-start gap-2.5">
                    <AlertTriangleIcon className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                        <h4 className="text-xs font-bold text-amber-800 dark:text-amber-300">Obat Belum Terdaftar di Katalog</h4>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {unmatchedMedicines.map((med, idx) => (
                                <span key={idx} className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 text-[11px] font-bold rounded-lg">{med}</span>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap gap-3 items-end bg-gray-50 dark:bg-[#151E24] p-4 rounded-xl border border-gray-200/80 dark:border-gray-800">
                <div className="sm:col-span-2 lg:flex-1 lg:min-w-[200px]">
                    <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">Pilih Obat</label>
                    <select className={selectCls} value={selectedMedicine} onChange={(e) => setSelectedMedicine(e.target.value)}>
                        <option value="">-- Pilih Obat --</option>
                        {medicines.map((m) => <option key={m.id} value={m.id}>{m.name} (Stok: {m.stock || 0})</option>)}
                    </select>
                </div>
                <div className="lg:w-20">
                    <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">Jumlah</label>
                    <input type="number" min="1" className="w-full bg-white dark:bg-[#1E272E] border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-center text-gray-800 dark:text-gray-100" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                </div>
                <div className="lg:w-28">
                    <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">Frekuensi</label>
                    <select className={selectCls} value={signaFreq} onChange={(e) => setSignaFreq(e.target.value)}>
                        {['1 x 1', '2 x 1', '3 x 1', '4 x 1'].map((f) => <option key={f}>{f}</option>)}
                    </select>
                </div>
                <div className="lg:w-28">
                    <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">Bentuk</label>
                    <select className={selectCls} value={signaForm} onChange={(e) => setSignaForm(e.target.value)}>
                        {['Tablet', 'Kapsul', 'Bungkus', 'Sirup', 'Tetes'].map((f) => <option key={f}>{f}</option>)}
                    </select>
                </div>
                <div className="lg:w-36">
                    <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">Waktu Pakai</label>
                    <select className={selectCls} value={signaTime} onChange={(e) => setSignaTime(e.target.value)}>
                        {['Sesudah Makan', 'Sebelum Makan', 'Saat Makan', 'Sebelum Tidur'].map((t) => <option key={t}>{t}</option>)}
                    </select>
                </div>
                <button
                    type="button" title="Tambah Obat" aria-label="Tambah Obat" onClick={handleAddItem}
                    className="h-10 px-4 lg:w-10 lg:px-0 bg-[#48CFA4] hover:bg-[#3bb890] text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] rounded-xl inline-flex items-center justify-center gap-1.5 font-bold text-xs transition-colors shadow-sm cursor-pointer"
                >
                    <PlusIcon className="w-5 h-5" /><span className="lg:hidden">Tambah</span>
                </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
                <table className="w-full text-sm text-left min-w-[540px]">
                    <thead className="bg-gray-50 dark:bg-[#151E24] text-gray-500 dark:text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                        <tr>
                            <th className="px-4 py-3">Obat</th>
                            <th className="px-4 py-3 w-24 whitespace-nowrap">Jumlah</th>
                            <th className="px-4 py-3">Aturan Pakai (Signa)</th>
                            <th className="px-4 py-3 w-16 text-center whitespace-nowrap">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {data.items.length === 0 ? (
                            <tr><td colSpan="4" className="text-center py-8 text-xs text-gray-400 font-semibold">Belum ada obat di dalam resep. Gunakan Scan Resep atau tambahkan manual di atas.</td></tr>
                        ) : data.items.map((item, index) => (
                            <tr key={index} className="hover:bg-gray-50/50 dark:hover:bg-[#151E24]/50">
                                <td className="px-4 py-3">
                                    <select
                                        className="w-full bg-white dark:bg-[#151E24] border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-800 dark:text-gray-200 cursor-pointer"
                                        value={item.medicine_id}
                                        onChange={(e) => {
                                            const sel = medicines.find((m) => String(m.id) === String(e.target.value));
                                            if (!sel) return;
                                            const next = [...data.items];
                                            next[index] = { ...next[index], medicine_id: sel.id, name: sel.name, sku: sel.sku };
                                            setData('items', next);
                                        }}
                                    >
                                        {medicines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                                    </select>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                    <input type="number" min="1" className="w-20 bg-white dark:bg-[#151E24] border border-gray-200 dark:border-gray-700 rounded-xl px-2 py-1.5 text-xs text-center font-mono tabular-nums text-gray-800 dark:text-gray-200 font-bold" value={item.quantity} onChange={(e) => handleItemChange(index, 'quantity', Math.max(1, parseInt(e.target.value, 10) || 1))} />
                                </td>
                                <td className="px-4 py-3">
                                    <input type="text" className="w-full bg-white dark:bg-[#151E24] border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-1.5 text-xs text-[#246A55] dark:text-[#67E2B4] font-semibold" value={item.signa} onChange={(e) => handleItemChange(index, 'signa', e.target.value)} />
                                </td>
                                <td className="px-4 py-3 text-center whitespace-nowrap">
                                    <button type="button" title="Hapus Baris" onClick={() => handleRemoveItem(index)} className="w-8 h-8 inline-flex items-center justify-center bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white rounded-xl transition-colors cursor-pointer">
                                        <TrashIcon className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
