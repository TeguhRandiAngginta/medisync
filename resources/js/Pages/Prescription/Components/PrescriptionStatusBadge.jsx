const STYLES = {
    full: ['SUDAH DITEBUS (DET)', 'bg-[#EAF5F0] dark:bg-[#253939] text-[#246A55] dark:text-[#67E2B4]'],
    partial: ['SEBAGIAN (DET X)', 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'],
    none: ['BELUM DITEBUS (NEDET)', 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'],
    trash: ['Dihapus', 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'],
};

export function dispensingState(resep) {
    const items = resep.items ?? [];
    const given = items.map((i) => Number(i.quantity_dispensed ?? 0));
    if (items.length > 0 && items.every((i, idx) => given[idx] >= i.quantity)) return 'full';
    if (given.every((g) => g === 0)) return 'none';
    return 'partial';
}

export default function PrescriptionStatusBadge({ resep, trashed }) {
    const [text, cls] = STYLES[trashed ? 'trash' : dispensingState(resep)];
    return <span className={`${cls} text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap`}>{text}</span>;
}
