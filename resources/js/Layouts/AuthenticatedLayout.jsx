import React, { useState, useEffect } from 'react';
import { usePage, router } from '@inertiajs/react';
import { CheckCircleIcon, AlertTriangleIcon } from '@/Components/Shared/Icons';
import SidebarNavContent from './Partials/SidebarNavContent';
import TopbarHeader from './Partials/TopbarHeader';
import CloseShiftModal from './Partials/CloseShiftModal';

export default function AuthenticatedLayout({ header, children }) {
    const { auth, flash, errors } = usePage().props;
    const user = auth.user;
    const userRole = user?.role?.slug || 'kasir';

    const [isDarkMode, setIsDarkMode] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [openMenu, setOpenMenu] = useState('dashboard');
    const [isCloseShiftModalOpen, setIsCloseShiftModalOpen] = useState(false);
    const [closingAmount, setClosingAmount] = useState('');
    const [closingNotes, setClosingNotes] = useState('');
    const [isClosingShift, setIsClosingShift] = useState(false);

    useEffect(() => {
        const dark = localStorage.getItem('theme') === 'dark';
        setIsDarkMode(dark);
        document.documentElement.classList.toggle('dark', dark);

        const currentPath = route().current();
        if (currentPath?.startsWith('dashboard')) setOpenMenu('dashboard');
        else if (['references', 'racks', 'suppliers', 'products'].some((p) => currentPath?.startsWith(p))) setOpenMenu('master');
        else if (['purchases', 'batches', 'stocks', 'stock-adjustments', 'audit-logs'].some((p) => currentPath?.startsWith(p))) setOpenMenu('inventory');
        else if (['pos', 'prescriptions', 'sales'].some((p) => currentPath?.startsWith(p))) setOpenMenu('transaction');
        else if (['reports', 'users'].some((p) => currentPath?.startsWith(p))) setOpenMenu('system');
    }, []);

    useEffect(() => {
        if (!isSidebarOpen) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') setIsSidebarOpen(false); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [isSidebarOpen]);

    const toggleTheme = () => {
        const next = !isDarkMode;
        setIsDarkMode(next);
        document.documentElement.classList.toggle('dark', next);
        localStorage.setItem('theme', next ? 'dark' : 'light');
    };

    const handleCloseShift = (e) => {
        e.preventDefault();
        setIsClosingShift(true);
        router.post(route('pos.shift.close'), { closing_amount: closingAmount, notes: closingNotes }, {
            onSuccess: () => { setIsCloseShiftModalOpen(false); setClosingAmount(''); setClosingNotes(''); },
            onFinish: () => setIsClosingShift(false),
        });
    };

    return (
        <div className="h-screen w-full font-sans bg-[#F4F7F6] dark:bg-[#151D23] text-slate-900 dark:text-slate-100 flex transition-colors duration-200 overflow-hidden">
            <aside className="hidden lg:flex w-[272px] xl:w-[288px] h-full flex-shrink-0 flex-col relative z-30">
                <SidebarNavContent userRole={userRole} openMenu={openMenu} setOpenMenu={setOpenMenu} />
            </aside>

            {isSidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true">
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={() => setIsSidebarOpen(false)} />
                    <aside className="relative w-[280px] max-w-[82vw] h-full shadow-2xl z-10">
                        <SidebarNavContent
                            userRole={userRole}
                            openMenu={openMenu}
                            setOpenMenu={setOpenMenu}
                            onCloseDrawer={() => setIsSidebarOpen(false)}
                        />
                    </aside>
                </div>
            )}

            <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
                <TopbarHeader
                    header={header}
                    user={user}
                    activeShift={auth.active_shift}
                    isDarkMode={isDarkMode}
                    toggleTheme={toggleTheme}
                    isProfileOpen={isProfileOpen}
                    setIsProfileOpen={setIsProfileOpen}
                    onOpenDrawer={() => setIsSidebarOpen(true)}
                    onOpenCloseShift={() => setIsCloseShiftModalOpen(true)}
                />

                <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6 relative z-10 custom-scrollbar">
                    {flash?.success && (
                        <div className="mb-4 p-3.5 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 rounded-xl flex items-start gap-2.5">
                            <CheckCircleIcon className="w-5 h-5 shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-bold text-xs">Berhasil</h4>
                                <p className="text-xs mt-0.5 font-medium">{flash.success}</p>
                            </div>
                        </div>
                    )}

                    {errors?.message && (
                        <div className="mb-4 p-3.5 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl flex items-start gap-2.5">
                            <AlertTriangleIcon className="w-5 h-5 shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-bold text-xs">Tindakan Gagal</h4>
                                <p className="text-xs mt-0.5 font-medium">{errors.message}</p>
                            </div>
                        </div>
                    )}

                    <div className="min-h-full rounded-2xl sm:rounded-3xl shadow-sm border p-4 sm:p-6 bg-white border-slate-200/80 text-slate-800 dark:bg-[#1E272E] dark:border-slate-800 dark:text-slate-100 transition-colors duration-200">
                        {children}
                    </div>
                </main>
            </div>

            <CloseShiftModal
                isOpen={isCloseShiftModalOpen}
                onClose={() => setIsCloseShiftModalOpen(false)}
                closingAmount={closingAmount}
                setClosingAmount={setClosingAmount}
                closingNotes={closingNotes}
                setClosingNotes={setClosingNotes}
                isClosingShift={isClosingShift}
                onSubmit={handleCloseShift}
            />
        </div>
    );
}
