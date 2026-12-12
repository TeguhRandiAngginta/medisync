import React, { useRef, useState, useEffect } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';
import InputError from '@/Components/InputError';
import { CameraIcon, TrashIcon, SaveIcon, CheckCircleIcon } from '@/Components/Shared/Icons';
import AvatarCropModal from './AvatarCropModal';

const MAX_AVATAR_BYTES = 5120 * 1024;
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const INPUT_CLASS = 'w-full px-3.5 py-2.5 rounded-xl text-sm font-medium bg-white dark:bg-[#151E24] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#48CFA4] focus:ring-2 focus:ring-[#48CFA4]/25 transition-colors';

export default function ProfileInformationCard({ mustVerifyEmail, status }) {
    const user = usePage().props.auth.user;
    const fileInputRef = useRef(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [cropSource, setCropSource] = useState({ open: false, url: null, mime: 'image/jpeg' });
    const [localFileError, setLocalFileError] = useState('');

    const { data, setData, post, errors, processing, recentlySuccessful } = useForm({
        _method: 'patch', name: user.name || '', email: user.email || '', phone: user.phone || '', avatar: null, remove_avatar: false,
    });

    useEffect(() => () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        if (cropSource.url) URL.revokeObjectURL(cropSource.url);
    }, [previewUrl, cropSource.url]);

    const closeCropModal = () => {
        if (cropSource.url) URL.revokeObjectURL(cropSource.url);
        setCropSource({ open: false, url: null, mime: 'image/jpeg' });
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setLocalFileError('');
        if (!ALLOWED_MIMES.includes(file.type)) return setLocalFileError('Format foto profil wajib JPG, JPEG, PNG, atau WEBP.');
        if (file.size > MAX_AVATAR_BYTES) return setLocalFileError('Ukuran foto profil maksimal 5 MB (5120 KB).');
        if (cropSource.url) URL.revokeObjectURL(cropSource.url);
        setCropSource({ open: true, url: URL.createObjectURL(file), mime: file.type });
    };

    const handleApplyCroppedFile = (croppedFile) => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(croppedFile));
        setData((prev) => ({ ...prev, avatar: croppedFile, remove_avatar: false }));
        closeCropModal();
    };

    const handleRemovePhoto = () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
        setLocalFileError('');
        setData((prev) => ({ ...prev, avatar: null, remove_avatar: Boolean(user.avatar_url) }));
    };

    const submit = (e) => {
        e.preventDefault();
        post(route('profile.update'), {
            forceFormData: true, preserveScroll: true,
            onSuccess: () => {
                if (previewUrl) URL.revokeObjectURL(previewUrl);
                setPreviewUrl(null);
                setData((prev) => ({ ...prev, avatar: null, remove_avatar: false }));
            },
        });
    };

    const displayAvatar = previewUrl || (!data.remove_avatar ? user.avatar_url : null);

    return (
        <section className="bg-white dark:bg-[#1E272E] p-5 sm:p-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <div className="mb-6">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Informasi Pribadi</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">Perbarui foto identitas, nama tampilan, serta kontak operasional Anda.</p>
            </div>

            <form onSubmit={submit} className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-[#151E24] border border-slate-200/80 dark:border-slate-800">
                    <div className="relative shrink-0 self-start sm:self-center">
                        {displayAvatar ? (
                            <img src={displayAvatar} alt={user.name} className="w-20 h-20 rounded-full object-cover border-2 border-[#48CFA4]/50 bg-[#EAF5F0] dark:bg-[#253939]" />
                        ) : (
                            <div className="w-20 h-20 rounded-full bg-[#EAF5F0] dark:bg-[#253939] border-2 border-[#BDE8D9] dark:border-[#30413B] flex items-center justify-center text-2xl font-extrabold text-[#246A55] dark:text-[#67E2B4] uppercase">
                                {user.name?.charAt(0) || 'U'}
                            </div>
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{user.name}</span>
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">{user.role?.name || 'Pengguna'}</span>
                            {user.branch?.name && <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-[#1E272E] dark:text-slate-300 dark:border-slate-700">{user.branch.name}</span>}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">JPG, JPEG, PNG, atau WEBP maks. 5 MB.</p>

                        <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="hidden" />
                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 dark:bg-[#1E272E] dark:hover:bg-[#253139] dark:text-slate-200 dark:border-slate-700 transition-colors cursor-pointer">
                                <CameraIcon className="w-3.5 h-3.5" />
                                <span>Unggah Foto</span>
                            </button>
                            {displayAvatar && (
                                <button type="button" onClick={handleRemovePhoto} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 dark:text-rose-300 dark:border-rose-500/30 transition-colors cursor-pointer">
                                    <TrashIcon className="w-3.5 h-3.5" />
                                    <span>Hapus Foto</span>
                                </button>
                            )}
                        </div>
                        <InputError message={localFileError || errors.avatar} className="mt-2" />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                        <label htmlFor="profile_name" className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1.5">Nama Lengkap</label>
                        <input id="profile_name" type="text" value={data.name} onChange={(e) => setData('name', e.target.value)} required autoComplete="name" className={INPUT_CLASS} />
                        <InputError message={errors.name} className="mt-1.5" />
                    </div>
                    <div>
                        <label htmlFor="profile_email" className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1.5">Alamat Email</label>
                        <input id="profile_email" type="email" value={data.email} onChange={(e) => setData('email', e.target.value)} required autoComplete="username" className={INPUT_CLASS} />
                        <InputError message={errors.email} className="mt-1.5" />
                    </div>
                    <div>
                        <label htmlFor="profile_phone" className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1.5">Nomor Telepon</label>
                        <input id="profile_phone" type="text" value={data.phone} onChange={(e) => setData('phone', e.target.value)} placeholder="0812xxxxxxxx" autoComplete="tel" className={INPUT_CLASS} />
                        <InputError message={errors.phone} className="mt-1.5" />
                    </div>
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
                        Alamat email Anda belum terverifikasi.{' '}
                        <Link href={route('verification.send')} method="post" as="button" className="font-bold underline hover:text-amber-900 dark:hover:text-white cursor-pointer">Kirim ulang tautan verifikasi</Link>
                        {status === 'verification-link-sent' && <p className="mt-1.5 font-semibold text-emerald-700 dark:text-emerald-300">Tautan verifikasi baru telah dikirim.</p>}
                    </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button type="submit" disabled={processing} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#48CFA4] hover:bg-[#3AB890] text-white shadow-sm dark:bg-[#253939] dark:text-[#67E2B4] dark:hover:bg-[#2d4747] dark:border dark:border-[#30413B] disabled:opacity-50 transition-colors cursor-pointer">
                        <SaveIcon className="w-4 h-4" />
                        <span>{processing ? 'Menyimpan...' : 'Simpan Profil'}</span>
                    </button>
                    {recentlySuccessful && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircleIcon className="w-4 h-4" />
                            <span>Profil tersimpan</span>
                        </span>
                    )}
                </div>
            </form>

            <AvatarCropModal isOpen={cropSource.open} sourceUrl={cropSource.url} sourceMime={cropSource.mime} onClose={closeCropModal} onApply={handleApplyCroppedFile} />
        </section>
    );
}
