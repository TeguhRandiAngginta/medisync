import React from 'react';
import InputError from '@/Components/InputError';
import { confidenceInputClass, ConfidenceBadge } from './ConfidenceFieldHelper';

const OPT_CLS = 'bg-white text-slate-900 dark:bg-[#151E24] dark:text-slate-100';

export default function PurchaseSupplierFieldPartial({
    supplierId,
    supplierList = [],
    confidenceScore,
    error,
    unregisteredSupplier,
    onSupplierChange,
    onClearUnregistered,
    onOpenQuickAddSupplierModal,
}) {
    return (
        <div>
            <div className="flex items-center justify-between mb-1.5 gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Pemasok / PBF *</label>
                <ConfidenceBadge score={confidenceScore} />
            </div>
            <select
                value={supplierId}
                onChange={(e) => {
                    onSupplierChange(e.target.value);
                    if (e.target.value) onClearUnregistered();
                }}
                required
                className={confidenceInputClass(confidenceScore, 'w-full px-3.5 py-2.5 rounded-xl text-xs font-medium')}
            >
                <option value="" className={OPT_CLS}>-- Pilih Supplier --</option>
                {supplierList.map((sup) => (
                    <option key={sup.id} value={sup.id} className={OPT_CLS}>{sup.name}</option>
                ))}
            </select>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px]">
                {unregisteredSupplier ? (
                    <span className="text-amber-700 dark:text-amber-300 font-medium truncate max-w-[190px]" title={unregisteredSupplier.name}>
                        "{unregisteredSupplier.name}" belum terdaftar
                    </span>
                ) : <span />}
                <div className="inline-flex items-center gap-2 ml-auto">
                    {unregisteredSupplier?.similarSupplier && (
                        <button
                            type="button"
                            onClick={() => { onSupplierChange(unregisteredSupplier.similarSupplier.id); onClearUnregistered(); }}
                            className="font-semibold text-slate-700 dark:text-slate-200 hover:underline whitespace-nowrap cursor-pointer"
                        >
                            Pakai {unregisteredSupplier.similarSupplier.name}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onOpenQuickAddSupplierModal}
                        className="font-bold text-[#246A55] dark:text-[#67E2B4] hover:underline whitespace-nowrap cursor-pointer"
                    >
                        + Tambah Supplier
                    </button>
                </div>
            </div>
            <InputError message={error} className="mt-1" />
        </div>
    );
}
