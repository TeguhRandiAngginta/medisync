import React from 'react';
import { CheckCircleIcon, AlertTriangleIcon, XCircleIcon } from '@/Components/Shared/Icons';
import { isLowConfidence, formatConfidencePct } from '@/Services/aiExtractionClient';
import PrescriptionAlternativesStrip from './PrescriptionAlternativesStrip';

const STATUS_META = {
    AVAILABLE: {
        label: 'Tersedia',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
        bar: 'border-l-4 border-l-emerald-500',
        Icon: CheckCircleIcon,
    },
    LOW_STOCK: {
        label: 'Terbatas',
        badge: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700/70',
        bar: 'border-l-4 border-l-amber-500',
        Icon: AlertTriangleIcon,
    },
    OUT_OF_STOCK: {
        label: 'Kosong',
        badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
        bar: 'border-l-4 border-l-rose-500',
        Icon: XCircleIcon,
    },
};

const formatRp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

export default function PrescriptionAvailabilityRow({ item, index, onUpdateRow, onSelectAlternative, onResetAlternative }) {
    const activeMed = item.selected_alternative || item.matched_medicine;
    const effectiveStock = item.selected_alternative ? item.selected_alternative.sellable_stock : item.sellable_stock;
    const effectiveStatus = effectiveStock <= 0 ? 'OUT_OF_STOCK' : (effectiveStock < item.requested_qty ? 'LOW_STOCK' : 'AVAILABLE');
    const meta = STATUS_META[effectiveStatus] || STATUS_META.OUT_OF_STOCK;
    const StatusIcon = meta.Icon;

    const unitPrice = Number(activeMed?.selling_price || 0);
    const fulfillableQty = effectiveStock > 0 ? Math.min(item.requested_qty, effectiveStock) : 0;
    const subtotal = activeMed && fulfillableQty > 0 ? fulfillableQty * unitPrice : 0;

    const lowMedConf = isLowConfidence(item.field_confidences?.medicine_name ?? item.confidence);
    const lowQtyConf = isLowConfidence(item.field_confidences?.quantity);
    const lowSignaConf = isLowConfidence(item.field_confidences?.signa);
    const showAlternatives = (item.alternatives?.length > 0) && (item.status !== 'AVAILABLE' || item.selected_alternative);

    return (
        <React.Fragment>
            <tr className={`block lg:table-row ${meta.bar} bg-white dark:bg-[#1E272E] hover:bg-gray-50/70 dark:hover:bg-[#212E36]/60 transition-colors p-3.5 lg:p-0 space-y-2.5 lg:space-y-0 border-b border-gray-100 dark:border-gray-800`}>
                <td className="block lg:table-cell lg:px-3.5 lg:py-3 align-top">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-xs font-bold text-gray-800 dark:text-gray-100">
                                {item.extracted_name}
                                {item.dosage_strength && <span className="ml-1 text-gray-500 font-normal">({item.dosage_strength})</span>}
                            </p>
                            {activeMed ? (
                                <p className="text-[11px] text-[#246A55] dark:text-[#67E2B4] font-semibold mt-0.5">
                                    {activeMed.name} <span className="font-mono tabular-nums text-[10px] opacity-80">({formatRp(unitPrice)}/{activeMed.base_unit || 'Unit'})</span>
                                </p>
                            ) : (
                                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-0.5">Belum terdaftar di katalog</p>
                            )}
                        </div>
                        <span className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-mono tabular-nums font-bold border ${
                            lowMedConf
                                ? 'bg-amber-50 text-amber-800 border-amber-400 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-500/80'
                                : 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-[#151E24] dark:text-gray-300 dark:border-gray-700'
                        }`}>
                            {formatConfidencePct(item.confidence)}
                        </span>
                    </div>
                    {item.selected_alternative && (
                        <button type="button" onClick={() => onResetAlternative(index)} className="mt-1 inline-flex text-[10px] font-bold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer">
                            Kembalikan ke obat awal
                        </button>
                    )}
                </td>

                <td className="block lg:table-cell lg:px-2.5 lg:py-3 align-top lg:w-24">
                    <label className="block lg:hidden text-[10px] font-bold text-gray-400 mb-1">Jumlah Diminta</label>
                    <input
                        type="number" min="1" value={item.requested_qty}
                        onChange={(e) => onUpdateRow(index, 'requested_qty', Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className={`w-full lg:w-20 px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums font-bold lg:text-center border ${
                            lowQtyConf ? 'bg-amber-50 border-amber-400 dark:bg-amber-950/40 dark:border-amber-500 text-gray-900 dark:text-amber-100' : 'bg-gray-50 dark:bg-[#151E24] border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100'
                        }`}
                    />
                </td>

                <td className="block lg:table-cell lg:px-2.5 lg:py-3 align-top lg:w-36">
                    <label className="block lg:hidden text-[10px] font-bold text-gray-400 mb-1">Aturan Pakai (Signa)</label>
                    <input
                        type="text" value={item.signa || ''} placeholder="3 x 1 Sesudah Makan"
                        onChange={(e) => onUpdateRow(index, 'signa', e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-xs border ${
                            lowSignaConf ? 'bg-amber-50 border-amber-400 dark:bg-amber-950/40 dark:border-amber-500 text-gray-900 dark:text-amber-100' : 'bg-gray-50 dark:bg-[#151E24] border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100'
                        }`}
                    />
                </td>

                <td className="flex items-center justify-between lg:table-cell lg:px-3 lg:py-3 align-top lg:text-right font-mono tabular-nums text-xs font-bold text-gray-700 dark:text-gray-200 whitespace-nowrap">
                    <span className="lg:hidden font-sans text-[11px] font-semibold text-gray-400">Stok FEFO</span>
                    <span>{effectiveStock} <span className="font-sans font-normal text-[11px] text-gray-400">{activeMed?.base_unit || 'Unit'}</span></span>
                </td>

                <td className="flex items-center justify-between lg:table-cell lg:px-3 lg:py-3 align-top lg:text-right font-mono tabular-nums text-xs whitespace-nowrap">
                    <span className="lg:hidden font-sans text-[11px] font-semibold text-gray-400">Estimasi Subtotal</span>
                    {subtotal > 0 ? (
                        <div>
                            <span className="font-bold text-gray-800 dark:text-gray-100 block">{formatRp(subtotal)}</span>
                            {effectiveStatus === 'LOW_STOCK' && <span className="text-[10px] text-amber-600 dark:text-amber-400 block">({fulfillableQty} tersedia)</span>}
                        </div>
                    ) : (
                        <span className="text-gray-400">-</span>
                    )}
                </td>

                <td className="flex items-center justify-between lg:table-cell lg:px-3.5 lg:py-3 align-top lg:text-right whitespace-nowrap">
                    <span className="lg:hidden text-[11px] font-semibold text-gray-400">Status</span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap ${meta.badge}`}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span>{meta.label}</span>
                    </span>
                </td>
            </tr>

            {showAlternatives && (
                <PrescriptionAlternativesStrip
                    alternatives={item.alternatives}
                    selectedAltId={item.selected_alternative?.id}
                    onSelect={(alt) => onSelectAlternative(index, alt)}
                />
            )}
        </React.Fragment>
    );
}
