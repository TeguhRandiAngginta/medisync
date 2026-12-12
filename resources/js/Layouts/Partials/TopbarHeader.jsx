import React, { useState, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import { MenuIcon } from '@/Components/Shared/Icons';
import { LayoutIcons } from './LayoutIcons';

export default function TopbarHeader({
    header,
    user,
    activeShift,
    isDarkMode,
    toggleTheme,
    isProfileOpen,
    setIsProfileOpen,
    onOpenDrawer,
    onOpenCloseShift,
}) {
    const [avatarFailed, setAvatarFailed] = useState(false);

    useEffect(() => {
        setAvatarFailed(false);
    }, [user?.avatar_url]);

    return (
        <header className="h-16 lg:h-20 flex-shrink-0 flex items-center justify-between gap-2 sm:gap-4 px-4 sm:px-6 lg:px-8 relative z-20 bg-white dark:bg-[#1E272E] border-b border-slate-200/80 dark:border-slate-800 transition-colors duration-200">
            <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1">
                <button
                    type="button"
                    onClick={onOpenDrawer}
                    aria-label="Buka Menu Navigasi"
                    className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151E24] text-slate-700 dark:text-slate-200 hover:border-[#48CFA4] transition-colors cursor-pointer"
                >
                    <MenuIcon className="w-5 h-5" />
                </button>

                {header && (
                    <h2 className="text-sm sm:text-base lg:text-lg font-bold truncate text-slate-900 dark:text-white">
                        {header}
                    </h2>
                )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                {activeShift && (
                    <div className="inline-flex items-center gap-2 pl-2.5 pr-1 py-1 rounded-xl bg-slate-50 dark:bg-[#151E24] border border-slate-200 dark:border-slate-700/90 shrink-0">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                            <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-200">
                                Shift Aktif
                            </span>
                        </span>
                        <button
                            type="button"
                            onClick={onOpenCloseShift}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-[#1E272E] text-rose-600 dark:text-rose-300 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:border-rose-300 dark:hover:border-rose-500/40 transition-colors whitespace-nowrap cursor-pointer"
                        >
                            Tutup Shift
                        </button>
                    </div>
                )}

                <button
                    type="button"
                    onClick={toggleTheme}
                    title={isDarkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                    aria-label="Ganti Tema"
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151E24] text-slate-700 dark:text-amber-300 hover:border-[#48CFA4] transition-colors cursor-pointer"
                >
                    {isDarkMode ? <LayoutIcons.Sun /> : <LayoutIcons.Moon />}
                </button>

                <div className="relative shrink-0">
                    <button
                        type="button"
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="flex items-center gap-2.5 focus:outline-none cursor-pointer"
                    >
                        <div className="text-right hidden md:block max-w-[140px]">
                            <p className="text-xs lg:text-sm font-bold truncate text-slate-900 dark:text-slate-100">{user.name}</p>
                            <p className="text-[11px] text-[#246A55] dark:text-[#67E2B4] font-semibold truncate">{user.role?.name || 'Pengguna'}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                            {user?.avatar_url && !avatarFailed ? (
                                <img
                                    src={user.avatar_url}
                                    alt={user.name}
                                    onError={() => setAvatarFailed(true)}
                                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover border border-[#BDE8D9] dark:border-[#30413B] bg-[#EAF5F0] dark:bg-[#253939]"
                                />
                            ) : (
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#EAF5F0] dark:bg-[#253939] border border-[#BDE8D9] dark:border-[#30413B] flex items-center justify-center text-[#246A55] dark:text-[#67E2B4] font-bold text-sm uppercase">
                                    {user?.name?.charAt(0) || 'U'}
                                </div>
                            )}
                            <div className={`hidden sm:block text-slate-500 dark:text-slate-300 transition-transform duration-200 ${isProfileOpen ? 'rotate-180' : ''}`}>
                                <LayoutIcons.ChevronDown />
                            </div>
                        </div>
                    </button>

                    {isProfileOpen && (
                        <>
                            <div className="fixed inset-0 z-30" onClick={() => setIsProfileOpen(false)} />
                            <div className="absolute right-0 mt-3 w-48 rounded-2xl shadow-xl border py-2 z-40 bg-white border-slate-200 dark:bg-[#1E272E] dark:border-slate-700">
                                <Link href={route('profile.edit')} onClick={() => setIsProfileOpen(false)} className="flex items-center px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-[#EAF5F0] hover:text-[#246A55] dark:hover:bg-[#253939] dark:hover:text-[#67E2B4] transition-colors">
                                    <LayoutIcons.User /> Pengaturan
                                </Link>
                                <Link href={route('logout')} method="post" as="button" className="flex items-center w-full text-left px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 transition-colors cursor-pointer">
                                    <LayoutIcons.Logout /> Keluar
                                </Link>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
