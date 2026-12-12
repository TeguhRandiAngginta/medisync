const TABS = [
    { key: 'active', label: 'Aktif', activeClass: 'bg-[#48CFA4] text-white dark:bg-[#253939] dark:text-[#67E2B4]' },
    { key: 'archive', label: 'Arsip Resep', activeClass: 'bg-[#246A55] text-white dark:bg-[#253939] dark:text-[#67E2B4]' },
    { key: 'trash', label: 'Trash', activeClass: 'bg-red-500 text-white' },
];

export default function PrescriptionTabs({ view, counts, activeDays, onChange }) {
    const label = (tab) => (tab.key === 'active' ? `${tab.label} (${activeDays} Hari Terakhir)` : tab.label);

    return (
        <div className="flex rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm">
            {TABS.map((tab) => {
                const selected = view === tab.key;
                const count = counts?.[tab.key] ?? 0;
                return (
                    <button
                        key={tab.key}
                        onClick={() => onChange(tab.key)}
                        className={`px-4 py-2.5 text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
                            selected
                                ? tab.activeClass
                                : 'bg-white dark:bg-[#1E272E] text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-[#151E24]'
                        }`}
                    >
                        <span>{label(tab)}</span>
                        {count > 0 && (
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                                selected ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                            }`}>
                                {count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
