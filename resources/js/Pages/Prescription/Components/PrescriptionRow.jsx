import { Link } from '@inertiajs/react';
import { ClipIcon, EditIcon, PrintIcon, RestoreIcon, TagIcon, TrashIcon } from '@/Components/Shared/Icons';
import PrescriptionStatusBadge from './PrescriptionStatusBadge';

const BTN = 'p-2 rounded-lg transition-all duration-200 cursor-pointer';

function retentionUntil(date, years) {
    const d = new Date(date);
    d.setFullYear(d.getFullYear() + years);
    return d.toLocaleDateString('id-ID');
}

export default function PrescriptionRow({ resep, view, retentionYears, selected, onSelect, onEtiket, onDelete, onRestore }) {
    const trashed = view === 'trash';

    return (
        <tr className={`border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-[#151E24] transition-colors ${selected ? 'bg-emerald-50/50 dark:bg-emerald-900/10' : ''}`}>
            <td className="px-4 py-5 text-center">
                <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onSelect(resep.id)}
                    className="rounded border-gray-300 text-[#48CFA4] focus:ring-[#48CFA4] dark:bg-gray-800 dark:border-gray-700 cursor-pointer"
                />
            </td>
            <td className="px-5 py-4 whitespace-nowrap">
                <div className="font-mono tabular-nums font-bold text-gray-800 dark:text-gray-200">{resep.prescription_number}</div>
                <div className="text-[10px] text-gray-400 mt-0.5 font-mono tabular-nums">
                    {new Date(resep.prescription_date).toLocaleDateString('id-ID')}
                    {view === 'archive' && ` | s.d. ${retentionUntil(resep.prescription_date, retentionYears)}`}
                </div>
                {resep.attachment && (
                    <a href={route('prescriptions.attachment', resep.id)} target="_blank" rel="noreferrer" className="text-[10px] text-[#48CFA4] inline-flex items-center gap-1 mt-1 hover:underline">
                        <ClipIcon className="w-3 h-3" />
                        <span>Lampiran</span>
                    </a>
                )}
            </td>
            <td className="px-5 py-4 min-w-[180px]">
                <div className="font-bold text-gray-800 dark:text-gray-200">{resep.patient_name}</div>
                <div className="text-xs text-gray-500">{resep.doctor_name}</div>
            </td>
            <td className="px-5 py-4 text-center whitespace-nowrap"><PrescriptionStatusBadge resep={resep} trashed={trashed} /></td>
            {trashed && (
                <td className="px-5 py-4 text-center text-xs text-gray-400 font-mono tabular-nums whitespace-nowrap">
                    {resep.deleted_at ? new Date(resep.deleted_at).toLocaleDateString('id-ID') : '-'}
                </td>
            )}
            <td className="px-5 py-4 text-center whitespace-nowrap">
                <div className="flex justify-center items-center gap-2">
                    {trashed ? (
                        <button onClick={() => onRestore(resep.id)} title="Pulihkan Resep" className={`${BTN} bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-500 hover:text-white`}>
                            <RestoreIcon />
                        </button>
                    ) : (
                        <>
                            <button title="Cetak Etiket Stiker" onClick={() => onEtiket(resep)} className={`${BTN} bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#48CFA4] dark:hover:text-white`}>
                                <TagIcon />
                            </button>
                            <a href={route('prescriptions.copy', resep.id)} target="_blank" rel="noreferrer" title="Cetak Copy Resep (PDF)" className={`${BTN} bg-gray-100 text-gray-600 hover:bg-gray-600 hover:text-white dark:bg-[#25333D] dark:text-gray-300 dark:hover:bg-gray-600`}>
                                <PrintIcon />
                            </a>
                            {resep.status === 'DRAFT' && (
                                <>
                                    <Link href={route('prescriptions.edit', resep.id)} title="Edit Resep" className={`${BTN} text-[#48CFA4] bg-[#EAF5F0] hover:bg-[#48CFA4] hover:text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#48CFA4] dark:hover:text-white`}>
                                        <EditIcon />
                                    </Link>
                                    <button title="Pindah ke Trash" onClick={() => onDelete(resep)} className={`${BTN} text-red-500 bg-red-50 hover:bg-red-500 hover:text-white dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-500 dark:hover:text-white`}>
                                        <TrashIcon />
                                    </button>
                                </>
                            )}
                        </>
                    )}
                </div>
            </td>
        </tr>
    );
}
