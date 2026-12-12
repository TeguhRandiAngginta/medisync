<?php

namespace App\Services\AI;

use InvalidArgumentException;

class ExtractionSchemas
{
    public const MODE_PRESCRIPTION_CHECK = 'prescription_check';
    public const MODE_PURCHASE_INVOICE = 'purchase_invoice';

    public static function supportedModes(): array
    {
        return [
            self::MODE_PRESCRIPTION_CHECK,
            self::MODE_PURCHASE_INVOICE,
        ];
    }

    public static function schemaFor(string $mode): array
    {
        return match ($mode) {
            self::MODE_PRESCRIPTION_CHECK => self::prescriptionCheckSchema(),
            self::MODE_PURCHASE_INVOICE   => self::purchaseInvoiceSchema(),
            default => throw new InvalidArgumentException("Mode ekstraksi tidak didukung: {$mode}"),
        };
    }

    public static function systemPromptFor(string $mode): string
    {
        return match ($mode) {
            self::MODE_PRESCRIPTION_CHECK => implode(' ', [
                'Anda adalah apoteker klinis yang membaca foto resep dokter secara harfiah dan anti-halusinasi.',
                'ATURAN IDENTITAS: (1) doctor_name diambil HANYA dari kop surat bagian atas atau stempel resmi bertuliskan gelar dr. / drg. / Sp. / SIP.',
                '(2) patient_name diambil HANYA dari tulisan tangan di bagian bawah atau kiri bawah lembar resep (biasanya setelah label Pro:, Nama:, Tn., Ny., An., Sdr., sering disertai umur atau alamat).',
                'DILARANG KERAS menyalin nama dokter dari kop/stempel ke kolom patient_name; bila nama pasien kosong atau tidak terbaca jelas, isi patient_name dengan null.',
                'ATURAN OBAT: Baca huruf demi huruf tulisan tangan pada tiap baris R/ apa adanya sesuai yang tertulis.',
                'DILARANG mengarang atau mengganti dengan nama obat lain yang hanya mirip huruf awalannya; bila tulisan meragukan, tulis ejaan sesuai huruf yang terlihat dan turunkan confidence (< 0.75).',
                'Kembalikan HANYA objek JSON valid sesuai skema yang diberikan.',
            ]),
            self::MODE_PURCHASE_INVOICE => implode(' ', [
                'Anda adalah asisten pengadaan farmasi yang mengekstrak foto faktur pembelian PBF secara presisi.',
                'DILARANG mengarang nomor batch, tanggal kedaluwarsa, atau harga yang tidak tertera.',
                'Gunakan format tanggal YYYY-MM-DD, angka numerik murni tanpa simbol mata uang, dan confidence 0.0 hingga 1.0.',
                'Kembalikan HANYA objek JSON valid sesuai skema yang diberikan.',
            ]),
            default => throw new InvalidArgumentException("Mode ekstraksi tidak didukung: {$mode}"),
        };
    }

    public static function userPromptFor(string $mode): string
    {
        return match ($mode) {
            self::MODE_PRESCRIPTION_CHECK => 'Ekstrak doctor_name (dari kop/stempel dr./drg.), patient_name (dari tulisan tangan Pro:/kiri bawah beserta konteksnya, JANGAN salin nama dokter), prescription_date (YYYY-MM-DD), notes, serta daftar obat R/ sesuai tulisan asli tanpa menebak nama obat lain yang mirip awalan hurufnya (medicine_name, dosage_strength, quantity, signa, confidence).',
            self::MODE_PURCHASE_INVOICE   => 'Ekstrak data faktur PBF (invoice_number, supplier_name, purchase_date, notes) serta seluruh baris item obat (medicine_name, quantity, uom, purchase_price, batch_number, expired_date, confidence).',
            default => throw new InvalidArgumentException("Mode ekstraksi tidak didukung: {$mode}"),
        };
    }

    private static function prescriptionCheckSchema(): array
    {
        return [
            'type' => 'object',
            'additionalProperties' => false,
            'required' => ['patient_name', 'doctor_name', 'prescription_date', 'notes', 'confidence_score', 'items'],
            'properties' => [
                'patient_name' => ['type' => ['string', 'null']],
                'doctor_name' => ['type' => ['string', 'null']],
                'prescription_date' => ['type' => ['string', 'null']],
                'notes' => ['type' => ['string', 'null']],
                'confidence_score' => ['type' => 'number', 'minimum' => 0, 'maximum' => 1],
                'items' => [
                    'type' => 'array',
                    'items' => [
                        'type' => 'object',
                        'additionalProperties' => false,
                        'required' => ['medicine_name', 'dosage_strength', 'quantity', 'signa', 'confidence'],
                        'properties' => [
                            'medicine_name' => ['type' => 'string'],
                            'dosage_strength' => ['type' => ['string', 'null']],
                            'quantity' => ['type' => 'integer', 'minimum' => 1],
                            'signa' => ['type' => ['string', 'null']],
                            'confidence' => ['type' => 'number', 'minimum' => 0, 'maximum' => 1],
                        ],
                    ],
                ],
            ],
        ];
    }

    private static function purchaseInvoiceSchema(): array
    {
        return [
            'type' => 'object',
            'additionalProperties' => false,
            'required' => ['invoice_number', 'supplier_name', 'purchase_date', 'notes', 'confidence_score', 'items'],
            'properties' => [
                'invoice_number' => ['type' => ['string', 'null']],
                'supplier_name' => ['type' => ['string', 'null']],
                'purchase_date' => ['type' => ['string', 'null']],
                'notes' => ['type' => ['string', 'null']],
                'confidence_score' => ['type' => 'number', 'minimum' => 0, 'maximum' => 1],
                'items' => [
                    'type' => 'array',
                    'items' => [
                        'type' => 'object',
                        'additionalProperties' => false,
                        'required' => ['medicine_name', 'quantity', 'uom', 'purchase_price', 'batch_number', 'expired_date', 'confidence'],
                        'properties' => [
                            'medicine_name' => ['type' => 'string'],
                            'quantity' => ['type' => 'integer', 'minimum' => 1],
                            'uom' => ['type' => ['string', 'null']],
                            'purchase_price' => ['type' => 'number', 'minimum' => 0],
                            'batch_number' => ['type' => ['string', 'null']],
                            'expired_date' => ['type' => ['string', 'null']],
                            'confidence' => ['type' => 'number', 'minimum' => 0, 'maximum' => 1],
                        ],
                    ],
                ],
            ],
        ];
    }
}
