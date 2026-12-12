import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import ProfileInformationCard from './Partials/ProfileInformationCard';
import ProfilePasswordCard from './Partials/ProfilePasswordCard';

export default function Edit({ mustVerifyEmail, status }) {
    return (
        <AuthenticatedLayout header="Pengaturan Profil">
            <Head title="Pengaturan Profil" />

            <div className="max-w-6xl mx-auto space-y-6 pb-8">
                <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                        Pengaturan Profil &amp; Keamanan
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                        Kelola identitas akun personel apotek, foto profil, dan kata sandi akses sistem.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7">
                        <ProfileInformationCard mustVerifyEmail={mustVerifyEmail} status={status} />
                    </div>
                    <div className="lg:col-span-5">
                        <ProfilePasswordCard />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
