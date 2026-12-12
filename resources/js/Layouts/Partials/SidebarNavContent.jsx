import React from 'react';
import { Link } from '@inertiajs/react';
import { CloseIcon } from '@/Components/Shared/Icons';
import { LayoutIcons } from './LayoutIcons';

export default function SidebarNavContent({
    userRole,
    openMenu,
    setOpenMenu,
    onCloseDrawer = null,
}) {
    const isActive = (path) => route().current(path);

    const NavGroup = ({ id, label, icon: Icon, children }) => {
        const isOpen = openMenu === id;
        return (
            <div className="mb-1.5">
                <button
                    type="button"
                    onClick={() => setOpenMenu(isOpen ? '' : id)}
                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl transition-all duration-200 group cursor-pointer ${
                        isOpen
                            ? 'bg-[#EAF5F0] dark:bg-[#253939] text-[#246A55] dark:text-[#67E2B4] font-bold shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-[#212E36] hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                >
                    <div className="flex items-center gap-3.5 min-w-0">
                        <Icon />
                        <span className="text-[13.5px] tracking-wide text-left truncate">{label}</span>
                    </div>
                    <div className={`transition-transform duration-200 ${isOpen ? 'rotate-90 text-[#246A55] dark:text-[#67E2B4]' : 'text-slate-400 dark:text-slate-500'}`}>
                        <LayoutIcons.ChevronRight />
                    </div>
                </button>

                <div className={`nav-dropdown-content overflow-hidden transition-all duration-200 ease-in-out ${isOpen ? 'max-h-[400px] opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
                    <div className="pl-10 pr-2 py-1.5 space-y-1 relative before:absolute before:left-[23px] before:top-3 before:bottom-3 before:w-[2px] before:bg-slate-200 dark:before:bg-slate-700/80 before:rounded-full">
                        {children}
                    </div>
                </div>
            </div>
        );
    };

    const SubNavItem = ({ href, label, path }) => {
        const active = isActive(path);
        return (
            <Link
                href={href}
                onClick={() => onCloseDrawer?.()}
                className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl transition-all duration-150 text-[13px] font-semibold relative ${
                    active
                        ? 'text-[#246A55] dark:text-[#67E2B4] bg-[#EAF5F0]/70 dark:bg-[#151E24] border border-[#48CFA4]/30 dark:border-[#30413B]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-[#212E36]'
                }`}
            >
                {active && <span className="absolute -left-[15px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#48CFA4]" />}
                <span className="truncate">{label}</span>
            </Link>
        );
    };

    const dashboardActive = isActive('dashboard');

    return (
        <div className="h-full flex flex-col bg-white dark:bg-[#1E272E] border-r border-slate-200/80 dark:border-slate-800">
            <div className="h-16 lg:h-20 px-6 flex items-center justify-between gap-3 shrink-0 bg-[#EBF7F2] dark:bg-[#151E24] border-b border-slate-200/60 dark:border-slate-800">
                <div className="flex items-center gap-3 min-w-0">
                    <LayoutIcons.Logo />
                    <span className="text-base font-extrabold tracking-widest uppercase truncate text-[#1E3A34] dark:text-white">
                        MEDISYNC
                    </span>
                </div>
                {onCloseDrawer && (
                    <button
                        type="button"
                        onClick={onCloseDrawer}
                        aria-label="Tutup Menu"
                        className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                        <CloseIcon className="w-5 h-5" />
                    </button>
                )}
            </div>

            <nav className="flex-1 px-3.5 pt-5 pb-4 overflow-y-auto custom-scrollbar">
                <Link
                    href={route('dashboard')}
                    onClick={() => { setOpenMenu('dashboard'); onCloseDrawer?.(); }}
                    className={`flex items-center gap-3.5 px-4 py-2.5 mb-1.5 rounded-2xl transition-all duration-200 ${
                        dashboardActive
                            ? 'bg-[#EAF5F0] dark:bg-[#253939] text-[#246A55] dark:text-[#67E2B4] font-bold shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-[#212E36] hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                >
                    <LayoutIcons.Dashboard />
                    <span className="text-[13.5px] tracking-wide">Dashboard</span>
                </Link>

                {['apoteker', 'superadmin'].includes(userRole) && (
                    <NavGroup id="master" label="Data Master" icon={LayoutIcons.DataReference}>
                        {userRole === 'superadmin' && <SubNavItem href={route('references.index')} path="references.*" label="Data Referensi" />}
                        <SubNavItem href={route('racks.index')} path="racks.*" label="Lokasi Rak" />
                        <SubNavItem href={route('suppliers.index')} path="suppliers.*" label="Pemasok / Supplier" />
                        <SubNavItem href={route('products.index')} path="products.*" label="Katalog Obat" />
                    </NavGroup>
                )}

                {['apoteker', 'superadmin'].includes(userRole) && (
                    <NavGroup id="inventory" label="Inventaris & Gudang" icon={LayoutIcons.Pembelian}>
                        <SubNavItem href={route('purchases.index')} path="purchases.*" label="Faktur Pembelian" />
                        <SubNavItem href={route('batches.index')} path="batches.*" label="Monitoring Batch & ED" />
                        <SubNavItem href={route('stock-adjustments.index')} path="stock-adjustments.*" label="Stock Opname" />
                        {userRole === 'superadmin' && <SubNavItem href={route('audit-logs.index')} path="audit-logs.*" label="Audit Log" />}
                    </NavGroup>
                )}

                {['kasir', 'apoteker', 'superadmin'].includes(userRole) && (
                    <NavGroup id="transaction" label="Transaksi & Layanan" icon={LayoutIcons.POS}>
                        <SubNavItem href={route('pos.index')} path="pos.*" label="Kasir (POS)" />
                        <SubNavItem href={route('prescriptions.index')} path="prescriptions.*" label="Resep Masuk" />
                        <SubNavItem href={route('sales.history')} path="sales.*" label="Riwayat Penjualan" />
                    </NavGroup>
                )}

                {userRole === 'superadmin' && (
                    <NavGroup id="system" label="Sistem & Laporan" icon={LayoutIcons.Audit}>
                        <SubNavItem href={route('reports.index')} path="reports.*" label="Laporan Pembukuan" />
                        <SubNavItem href={route('users.index')} path="users.*" label="Manajemen Pengguna" />
                    </NavGroup>
                )}
            </nav>

            <div className="p-5 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
                <div className="flex items-center gap-2">
                    <div className="w-0.5 h-3 bg-[#48CFA4]" />
                    <span className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">Pharmacy Management System</span>
                </div>
            </div>
        </div>
    );
}
