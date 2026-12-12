import { QuarantineIcon } from '@/Components/Shared/Icons';
import BatchStatusBadge from './BatchStatusBadge';

const QUARANTINABLE = ['BLOCKED', 'EXPIRED'];

export default function BatchRow({ batch, onQuarantine }) {
    const canQuarantine = QUARANTINABLE.includes(batch.fefo_status);

    return (
        <tr className="hover:bg-slate-50 dark:hover:bg-[#151E24] transition-colors">
            <td className="px-5 py-4 min-w-[200px]">
                <div className="font-bold text-slate-900 dark:text-white">{batch.medicine?.name || 'Nama Obat Tidak Tersedia'}</div>
                <div className="text-xs text-slate-600 dark:text-slate-300 font-mono whitespace-nowrap mt-0.5">{batch.medicine?.sku}</div>
            </td>
            <td className="px-5 py-4 font-mono tabular-nums font-bold text-[#246A55] dark:text-[#67E2B4] whitespace-nowrap">
                {batch.batch_number}
            </td>
            <td className="px-5 py-4 text-slate-700 dark:text-slate-200 font-medium min-w-[160px]">
                {batch.purchase_detail?.purchase?.supplier?.name || 'Pembelian Langsung'}
            </td>
            <td className="px-5 py-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white whitespace-nowrap">
                {batch.stock_quantity} <span className="text-xs font-sans font-normal text-slate-600 dark:text-slate-300">{batch.medicine?.base_unit}</span>
            </td>
            <td className="px-5 py-4 font-mono tabular-nums text-slate-800 dark:text-slate-100 font-bold whitespace-nowrap">
                <div>{batch.expired_date}</div>
                <div className="text-xs font-sans font-normal text-slate-600 dark:text-slate-300">{batch.days_left} hari</div>
            </td>
            <td className="px-5 py-4 text-center whitespace-nowrap">
                <BatchStatusBadge status={batch.fefo_status} />
            </td>
            <td className="px-5 py-4 text-center whitespace-nowrap">
                {canQuarantine ? (
                    <button
                        type="button"
                        onClick={() => onQuarantine(batch)}
                        title="Karantina ke Stock Opname"
                        aria-label="Karantina ke Stock Opname"
                        className="w-8 h-8 inline-flex items-center justify-center rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white transition-colors cursor-pointer"
                    >
                        <QuarantineIcon className="w-4 h-4" />
                    </button>
                ) : (
                    <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">-</span>
                )}
            </td>
        </tr>
    );
}
