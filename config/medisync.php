<?php

return [
    // Batas minimum sisa umur batch (hari) agar layak dijual di kasir.
    // Batch dengan expired_date <= hari ini + nilai ini diblokir.
    'min_sellable_days' => (int) env('MEDISYNC_MIN_SELLABLE_DAYS', 30),

    // Batas peringatan (hari): sisa umur > min_sellable_days s.d. nilai ini = WARNING.
    'warning_days' => (int) env('MEDISYNC_WARNING_DAYS', 90),

    // Resep masuk: jendela tampilan aktif (hari) dan masa retensi arsip (tahun).
    'prescription_active_days'    => (int) env('MEDISYNC_PRESCRIPTION_ACTIVE_DAYS', 90),
    'prescription_retention_years' => (int) env('MEDISYNC_PRESCRIPTION_RETENTION_YEARS', 5),

    // Identitas apotek untuk dokumen cetak (salinan resep).
    'pharmacy' => [
        'name'      => env('PHARMACY_NAME', 'APOTEK MEDISYNC'),
        'address'   => env('PHARMACY_ADDRESS', 'Jl. Kesehatan No. 10, Kota Anda'),
        'phone'     => env('PHARMACY_PHONE', '0812-3456-7890'),
        'sipa'      => env('PHARMACY_SIA', ''),
        'pharmacist' => env('PHARMACY_PHARMACIST', ''),
        'sipa_apoteker' => env('PHARMACY_SIPA', ''),
    ],
];
