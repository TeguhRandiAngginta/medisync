import React from 'react';
import { useForm } from '@inertiajs/react';
import { PlusIcon } from '@/Components/Shared/Icons';

export default function PosOpenShiftCard() {
    const form = useForm({ opening_amount: '' });

    const handleSubmit = (e) => {
        e.preventDefault();
        form.post(route('pos.shift.open'));
    };

    return (
        <div className="flex items-center justify-center h-[calc(100vh-140px)]">
            <div className="bg-white dark:bg-[#1E272E] p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 max-w-md w-full text-center">
                <div className="w-16 h-16 bg-[#EAF5F0] dark:bg-[#253939] rounded-2xl flex items-center justify-center mx-auto mb-5">
                    <PlusIcon className="w-8 h-8 text-[#48CFA4]" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">Buka Shift Kasir</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
                    Masukkan nominal uang modal awal di laci kasir untuk memulai sesi transaksi hari ini.
                </p>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <input
                            type="number"
                            min="0"
                            required
                            placeholder="Nominal modal awal (cth: 100000)"
                            className="w-full px-4 py-3.5 bg-gray-50 dark:bg-[#151E24] border border-gray-200 dark:border-gray-700 rounded-2xl focus:border-[#48CFA4] focus:ring-2 focus:ring-[#48CFA4]/20 text-gray-900 dark:text-gray-100 font-mono text-lg text-center font-bold"
                            value={form.data.opening_amount}
                            onChange={(e) => form.setData('opening_amount', e.target.value)}
                        />
                        {form.errors.opening_amount && <p className="text-rose-500 text-xs mt-2">{form.errors.opening_amount}</p>}
                    </div>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="w-full py-3.5 bg-[#48CFA4] hover:bg-[#3AB890] text-white rounded-2xl font-bold text-sm shadow-md disabled:opacity-50 transition-colors cursor-pointer"
                    >
                        {form.processing ? 'Membuka Shift...' : 'Buka Shift Sekarang'}
                    </button>
                </form>
            </div>
        </div>
    );
}
