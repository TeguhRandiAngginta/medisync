import React from 'react';
import { ClipIcon } from '@/Components/Shared/Icons';

export default function PrescriptionPatientCardPartial({
    data,
    setData,
    handleDoctorChange,
    handleImageUpload,
}) {
    return (
        <div className="bg-white dark:bg-[#1E272E] p-5 sm:p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                    <span className="w-2 h-4 bg-[#48CFA4] rounded-full" />
                    Informasi Pasien &amp; Dokter
                </h3>
                <label className="w-fit inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#151E24] text-gray-700 dark:text-gray-200 hover:border-[#48CFA4] cursor-pointer">
                    <ClipIcon className="w-3.5 h-3.5 text-[#48CFA4]" />
                    <span>{data.attachment ? data.attachment.name : 'Lampirkan Berkas'}</span>
                    <input type="file" accept="image/*,.pdf" onChange={handleImageUpload} className="hidden" />
                </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">Nama Pasien *</label>
                    <input
                        type="text"
                        className="w-full bg-gray-50 dark:bg-[#151E24] border border-gray-200 dark:border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-gray-800 dark:text-gray-100 focus:border-[#48CFA4] focus:ring-2 focus:ring-[#48CFA4]/20"
                        value={data.patient_name}
                        onChange={(e) => setData('patient_name', e.target.value)}
                        placeholder="Masukkan nama pasien"
                        required
                    />
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">Nama Dokter *</label>
                    <input
                        type="text"
                        className="w-full bg-gray-50 dark:bg-[#151E24] border border-gray-200 dark:border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-100 focus:border-[#48CFA4] focus:ring-2 focus:ring-[#48CFA4]/20"
                        value={data.doctor_name}
                        onChange={handleDoctorChange}
                        onBlur={handleDoctorChange}
                        placeholder="dr. Nama Dokter"
                        required
                    />
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">Tanggal Resep *</label>
                    <input
                        type="date"
                        className="w-full bg-gray-50 dark:bg-[#151E24] border border-gray-200 dark:border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono tabular-nums text-gray-800 dark:text-gray-100 focus:border-[#48CFA4] focus:ring-2 focus:ring-[#48CFA4]/20"
                        value={data.prescription_date}
                        onChange={(e) => setData('prescription_date', e.target.value)}
                        required
                    />
                </div>
            </div>
        </div>
    );
}
