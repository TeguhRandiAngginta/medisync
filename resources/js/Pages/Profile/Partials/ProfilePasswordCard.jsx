import React, { useRef, useState } from 'react';
import { useForm } from '@inertiajs/react';
import InputError from '@/Components/InputError';
import { EyeIcon, SaveIcon, CheckCircleIcon } from '@/Components/Shared/Icons';

const INPUT_CLASS = 'w-full pl-3.5 pr-10 py-2.5 rounded-xl text-sm font-medium bg-white dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#48CFA4] focus:ring-2 focus:ring-[#48CFA4]/25 transition-colors';

export default function ProfilePasswordCard() {
    const passwordInput = useRef(null);
    const currentPasswordInput = useRef(null);
    const [showPasswords, setShowPasswords] = useState(false);

    const { data, setData, errors, put, reset, processing, recentlySuccessful } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (err) => {
                if (err.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }
                if (err.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    const inputType = showPasswords ? 'text' : 'password';

    return (
        <section className="bg-white dark:bg-[#1E272E] p-5 sm:p-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            <div>
                <div className="flex items-start justify-between gap-2 mb-6">
                    <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Keamanan Akun</h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                            Gunakan kombinasi kata sandi minimal 8 karakter yang kuat dan unik.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowPasswords((v) => !v)}
                        title={showPasswords ? 'Sembunyikan Password' : 'Tampilkan Password'}
                        className="w-9 h-9 rounded-xl shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151E24] text-slate-600 dark:text-slate-300 hover:border-[#48CFA4] flex items-center justify-center transition-colors cursor-pointer"
                    >
                        <EyeIcon className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="current_password" className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                            Password Saat Ini
                        </label>
                        <input
                            id="current_password"
                            ref={currentPasswordInput}
                            type={inputType}
                            value={data.current_password}
                            onChange={(e) => setData('current_password', e.target.value)}
                            autoComplete="current-password"
                            placeholder="Masukkan password aktif"
                            className={INPUT_CLASS}
                        />
                        <InputError message={errors.current_password} className="mt-1.5" />
                    </div>

                    <div>
                        <label htmlFor="new_password" className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                            Password Baru
                        </label>
                        <input
                            id="new_password"
                            ref={passwordInput}
                            type={inputType}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoComplete="new-password"
                            placeholder="Minimal 8 karakter"
                            className={INPUT_CLASS}
                        />
                        <InputError message={errors.password} className="mt-1.5" />
                    </div>

                    <div>
                        <label htmlFor="password_confirmation" className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                            Konfirmasi Password Baru
                        </label>
                        <input
                            id="password_confirmation"
                            type={inputType}
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            autoComplete="new-password"
                            placeholder="Ulangi password baru"
                            className={INPUT_CLASS}
                        />
                        <InputError message={errors.password_confirmation} className="mt-1.5" />
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-slate-800 hover:bg-slate-900 text-white dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
                        >
                            <SaveIcon className="w-4 h-4" />
                            <span>{processing ? 'Memperbarui...' : 'Perbarui Password'}</span>
                        </button>
                        {recentlySuccessful && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                <CheckCircleIcon className="w-4 h-4" />
                                <span>Password diperbarui</span>
                            </span>
                        )}
                    </div>
                </form>
            </div>
        </section>
    );
}
