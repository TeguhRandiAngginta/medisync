const STYLES = {
    EXPIRED: { cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30', label: 'Kedaluwarsa' },
    BLOCKED: { cls: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30', label: 'Blokir' },
    WARNING: { cls: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30', label: 'Warning' },
    AMAN: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30', label: 'Aman' },
};

export default function BatchStatusBadge({ status }) {
    const s = STYLES[status] ?? STYLES.AMAN;

    return (
        <span className={`inline-block whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-bold border ${s.cls}`}>
            {s.label}
        </span>
    );
}
