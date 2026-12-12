<?php

namespace App\Services\AI;

use Illuminate\Support\Facades\Log;

class ImageCompressor
{
    public const MAX_DIMENSION = 1024;
    public const JPEG_QUALITY = 78;

    public const PRESCRIPTION_MAX_DIMENSION = 1536;
    public const PRESCRIPTION_JPEG_QUALITY = 88;

    /**
     * Kompres gambar sesuai mode dokumen:
     * - prescription_check: maks 1536px, JPEG kualitas 88 (menjaga ketajaman tulisan tangan dokter).
     * - purchase_invoice / default: maks 1024px, JPEG kualitas 78.
     *
     * @return array{base64: string, mime_type: string, size_bytes: int, compressed: bool}
     */
    public function compressForMode(string $base64, string $mimeType, string $mode): array
    {
        if ($mode === ExtractionSchemas::MODE_PRESCRIPTION_CHECK) {
            return $this->compress($base64, $mimeType, self::PRESCRIPTION_MAX_DIMENSION, self::PRESCRIPTION_JPEG_QUALITY);
        }

        return $this->compress($base64, $mimeType, self::MAX_DIMENSION, self::JPEG_QUALITY);
    }

    /**
     * Perkecil sisi terpanjang maks $maxDimension dan encode ulang ke JPEG kualitas $jpegQuality sebelum base64.
     * Bila GD tidak tersedia / gambar gagal didekode, gambar asli dikembalikan apa adanya.
     *
     * @return array{base64: string, mime_type: string, size_bytes: int, compressed: bool}
     */
    public function compress(
        string $base64,
        string $mimeType,
        int $maxDimension = self::MAX_DIMENSION,
        int $jpegQuality = self::JPEG_QUALITY
    ): array {
        $maxDimension = max(64, $maxDimension);
        $jpegQuality = max(1, min(100, $jpegQuality));
        $binary = base64_decode($base64, true);
        $fallback = [
            'base64'     => $base64,
            'mime_type'  => $mimeType,
            'size_bytes' => $binary === false ? 0 : strlen($binary),
            'compressed' => false,
        ];

        if ($binary === false || !function_exists('imagecreatefromstring') || !function_exists('imagejpeg')) {
            Log::warning('Kompresi gambar dilewati: ekstensi GD tidak tersedia.');
            return $fallback;
        }

        $source = @imagecreatefromstring($binary);
        if ($source === false) {
            Log::warning('Kompresi gambar dilewati: GD gagal membaca gambar.');
            return $fallback;
        }

        $source = $mimeType === 'image/jpeg' ? $this->applyExifOrientation($source, $binary) : $source;

        $width = imagesx($source);
        $height = imagesy($source);
        $ratio = min(1.0, $maxDimension / max($width, $height));
        $newW = max(1, (int) round($width * $ratio));
        $newH = max(1, (int) round($height * $ratio));

        $canvas = imagecreatetruecolor($newW, $newH);
        imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255)); // latar putih untuk PNG/WEBP transparan
        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $newW, $newH, $width, $height);

        ob_start();
        imagejpeg($canvas, null, $jpegQuality);
        $jpeg = (string) ob_get_clean();

        imagedestroy($source);
        imagedestroy($canvas);

        if ($jpeg === '') {
            return $fallback;
        }

        return [
            'base64'     => base64_encode($jpeg),
            'mime_type'  => 'image/jpeg',
            'size_bytes' => strlen($jpeg),
            'compressed' => true,
        ];
    }

    /** Foto HP sering memakai flag EXIF orientation; GD mengabaikannya sehingga harus dirotasi manual. */
    private function applyExifOrientation(\GdImage $image, string $binary): \GdImage
    {
        if (!function_exists('exif_read_data') || !function_exists('imagerotate')) {
            return $image;
        }

        $exif = @exif_read_data('data://application/octet-stream;base64,' . base64_encode($binary));
        $angle = match ((int) ($exif['Orientation'] ?? 1)) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        if ($angle === 0) {
            return $image;
        }

        $rotated = imagerotate($image, $angle, 0);

        return $rotated !== false ? $rotated : $image;
    }
}
