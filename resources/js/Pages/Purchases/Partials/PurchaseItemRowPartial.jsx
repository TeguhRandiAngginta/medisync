import React from 'react';
import InputError from '@/Components/InputError';
import { TrashIcon } from '@/Components/Shared/Icons';
import { confidenceInputClass, ConfidenceBadge } from './ConfidenceFieldHelper';
import MedicineSuggestionPopover from './MedicineSuggestionPopover';
import UnitConversionBoxPartial from './UnitConversionBoxPartial';

const UOM_OPTIONS = ['Tablet', 'Strip', 'Box', 'Botol', 'Ampul', 'Pcs'];
const OPT_CLS = 'bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100';

export default function PurchaseItemRowPartial({
    item, index, totalRows, errors, medicineList,
    onItemChange, onRequestRemoveItem, onOpenQuickAddMedicineModal, formatRupiah,
}) {
    const conf = item.field_confidences || {};
    const baseUnit = medicineList.find((m) => String(m.id) === String(item.medicine_id))?.base_unit || '';

    return (
        <tr className="block lg:table-row p-4 lg:p-0 rounded-2xl lg:rounded-none border border-slate-200 dark:border-slate-700/80 lg:border-0 bg-slate-50/50 dark:bg-[#151E24]/70 lg:bg-transparent hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition-colors space-y-3 lg:space-y-0 align-top">
            <td className="block lg:table-cell lg:px-2 lg:py-3">
                <div className="flex items-center justify-between mb-1 gap-2">
                    <span className="text-[11px] lg:text-[10px] text-slate-700 dark:text-slate-300 font-bold lg:font-semibold truncate">
                        {item.raw_name ? `Nota: ${item.raw_name}` : `Obat Master #${index + 1}`}
                    </span>
                    <ConfidenceBadge score={conf.medicine_id} compact />
                </div>
                <div className="flex items-center gap-1.5">
                    <select
                        value={item.medicine_id}
                        onChange={(e) => onItemChange(index, 'medicine_id', e.target.value)}
                        required
                        className={confidenceInputClass(conf.medicine_id, 'flex-1 min-w-0 text-xs px-3 py-2 rounded-xl font-medium')}
                    >
                        <option value="" className={OPT_CLS}>-- Pilih Obat Katalog --</option>
                        {medicineList.map((med) => (
                            <option key={med.id} value={med.id} className={OPT_CLS}>{med.sku} - {med.name}</option>
                        ))}
                    </select>
                    <MedicineSuggestionPopover
                        item={item}
                        index={index}
                        onSelectCandidate={(id) => onItemChange(index, 'medicine_id', id)}
                        onOpenQuickAddMedicine={onOpenQuickAddMedicineModal}
                    />
                </div>
                <InputError message={errors[`items.${index}.medicine_id`]} className="mt-1" />
            </td>

            <td className="block lg:table-cell lg:px-2 lg:py-3 whitespace-nowrap">
                <div className="flex items-center justify-between lg:justify-end mb-1 min-h-[18px]">
                    <span className="lg:hidden text-[11px] font-bold text-slate-700 dark:text-slate-200">Nomor Batch Pabrik *</span>
                    <ConfidenceBadge score={conf.batch_number} compact />
                </div>
                <input
                    type="text" value={item.batch_number} required placeholder="BATCH001"
                    onChange={(e) => onItemChange(index, 'batch_number', e.target.value)}
                    className={confidenceInputClass(conf.batch_number, 'w-full text-xs px-3 py-2 rounded-xl uppercase font-mono tabular-nums')}
                />
                <InputError message={errors[`items.${index}.batch_number`]} className="mt-1" />
            </td>

            <td className="block lg:table-cell lg:px-2 lg:py-3 whitespace-nowrap">
                <div className="flex items-center justify-between lg:justify-end mb-1 min-h-[18px]">
                    <span className="lg:hidden text-[11px] font-bold text-slate-700 dark:text-slate-200">Tanggal Kedaluwarsa *</span>
                    <ConfidenceBadge score={conf.expired_date} compact />
                </div>
                <input
                    type="date" value={item.expired_date} required
                    onChange={(e) => onItemChange(index, 'expired_date', e.target.value)}
                    className={confidenceInputClass(conf.expired_date, 'w-full text-xs px-3 py-2 rounded-xl font-mono tabular-nums font-medium')}
                />
                <InputError message={errors[`items.${index}.expired_date`]} className="mt-1" />
            </td>

            <td className="block lg:table-cell lg:px-2 lg:py-3">
                <div className="flex items-center justify-between lg:justify-end gap-1 mb-1 min-h-[18px]">
                    <span className="lg:hidden text-[11px] font-bold text-slate-700 dark:text-slate-200">Jumlah &amp; Satuan *</span>
                    <div className="flex items-center gap-1">
                        <ConfidenceBadge score={conf.quantity} compact />
                        <ConfidenceBadge score={conf.uom} compact />
                    </div>
                </div>
                <div className="flex gap-1.5">
                    <input
                        type="number" min="1" value={item.quantity} required
                        onChange={(e) => onItemChange(index, 'quantity', e.target.value)}
                        className={confidenceInputClass(conf.quantity, 'w-20 lg:w-16 text-xs text-center px-2 py-2 rounded-xl font-mono tabular-nums font-bold')}
                    />
                    <select
                        value={item.uom}
                        onChange={(e) => onItemChange(index, 'uom', e.target.value)}
                        className={confidenceInputClass(conf.uom, 'flex-1 min-w-[88px] text-xs px-2.5 py-2 rounded-xl font-medium')}
                    >
                        {UOM_OPTIONS.map((u) => <option key={u} value={u} className={OPT_CLS}>{u}</option>)}
                    </select>
                </div>
                <UnitConversionBoxPartial
                    uom={item.uom}
                    baseUnit={baseUnit}
                    quantity={item.quantity}
                    conversionFactor={item.conversion_factor}
                    purchasePrice={item.purchase_price}
                    onFactorChange={(val) => onItemChange(index, 'conversion_factor', val)}
                    formatRupiah={formatRupiah}
                />
                <InputError message={errors[`items.${index}.quantity`]} className="mt-1" />
                <InputError message={errors[`items.${index}.conversion_factor`]} className="mt-1" />
            </td>

            <td className="block lg:table-cell lg:px-2 lg:py-3 whitespace-nowrap">
                <div className="flex items-center justify-between lg:justify-end mb-1 min-h-[18px]">
                    <span className="lg:hidden text-[11px] font-bold text-slate-700 dark:text-slate-200">Harga Beli per {item.uom} *</span>
                    <ConfidenceBadge score={conf.purchase_price} compact />
                </div>
                <div className="relative">
                    <span className="absolute left-3 top-2 text-slate-500 dark:text-slate-400 text-xs">Rp</span>
                    <input
                        type="number" min="0" value={item.purchase_price} required
                        onChange={(e) => onItemChange(index, 'purchase_price', e.target.value)}
                        className={confidenceInputClass(conf.purchase_price, 'w-full text-xs pl-8 pr-2.5 py-2 rounded-xl font-mono tabular-nums font-bold')}
                    />
                </div>
                <InputError message={errors[`items.${index}.purchase_price`]} className="mt-1" />
            </td>

            <td className="flex items-center justify-between lg:table-cell lg:px-2 lg:py-3 lg:pt-8 lg:text-right font-mono tabular-nums text-xs font-bold text-[#246A55] dark:text-[#67E2B4] whitespace-nowrap pt-2 border-t border-slate-200/80 dark:border-slate-700/60 lg:border-0">
                <span className="lg:hidden font-sans text-[11px] font-bold text-slate-600 dark:text-slate-300">Subtotal Baris</span>
                <span>{formatRupiah(item.subtotal)}</span>
            </td>

            <td className="flex justify-end lg:table-cell lg:px-2 lg:py-3 lg:pt-7 lg:text-center whitespace-nowrap">
                <button
                    type="button"
                    title="Hapus Baris"
                    onClick={() => onRequestRemoveItem(index)}
                    disabled={totalRows === 1}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-500 hover:text-white disabled:opacity-25 transition-colors cursor-pointer"
                >
                    <TrashIcon className="w-4 h-4" />
                </button>
            </td>
        </tr>
    );
}
