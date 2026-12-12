import PrescriptionRow from './PrescriptionRow';

const EMPTY = {
    active: 'Tidak ada resep dalam jendela aktif.',
    archive: 'Belum ada resep di arsip.',
    trash: 'Keranjang sampah resep kosong.',
};

export default function PrescriptionTable({ prescriptions, view, selectedIds, onSelectAll, ...rowProps }) {
    const trashed = view === 'trash';
    const allSelected = prescriptions.length > 0 && selectedIds.length === prescriptions.length;

    return (
        <div className="overflow-x-auto bg-white dark:bg-[#1E272E] rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 transition-colors duration-300">
            <table className="w-full text-sm text-left">
                <thead className="text-[11px] text-gray-500 dark:text-gray-300 uppercase bg-gray-50 dark:bg-[#151E24] border-b border-gray-100 dark:border-gray-800 tracking-wider">
                    <tr>
                        <th className="px-4 py-4 w-10 text-center">
                            <input type="checkbox" checked={allSelected} onChange={onSelectAll} className="rounded border-gray-300 text-[#48CFA4] focus:ring-[#48CFA4] dark:bg-gray-800 dark:border-gray-700 cursor-pointer" />
                        </th>
                        <th className="px-6 py-4 font-bold">Nomor &amp; Lampiran</th>
                        <th className="px-6 py-4 font-bold">Pasien &amp; Dokter</th>
                        <th className="px-6 py-4 font-bold text-center">Status</th>
                        {trashed && <th className="px-6 py-4 font-bold text-center">Dihapus Pada</th>}
                        <th className="px-6 py-4 font-bold text-center">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    {prescriptions.length === 0 ? (
                        <tr>
                            <td colSpan={trashed ? 6 : 5} className="px-6 py-16 text-center text-gray-400 dark:text-gray-500">{EMPTY[view]}</td>
                        </tr>
                    ) : (
                        prescriptions.map((resep) => (
                            <PrescriptionRow key={resep.id} resep={resep} view={view} selected={selectedIds.includes(resep.id)} {...rowProps} />
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
