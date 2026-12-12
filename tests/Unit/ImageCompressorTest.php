<?php

namespace Tests\Unit;

use App\Services\AI\ImageCompressor;
use PHPUnit\Framework\TestCase;

class ImageCompressorTest extends TestCase
{
    public function test_large_png_is_resized_to_max_1024px_jpeg(): void
    {
        if (!function_exists('imagecreatetruecolor')) {
            $this->markTestSkipped('Ekstensi GD tidak aktif.');
        }

        $img = imagecreatetruecolor(2400, 1200);
        ob_start();
        imagepng($img);
        $png = (string) ob_get_clean();

        $out = (new ImageCompressor())->compress(base64_encode($png), 'image/png');
        [$w, $h] = getimagesizefromstring(base64_decode($out['base64']));

        $this->assertTrue($out['compressed']);
        $this->assertSame('image/jpeg', $out['mime_type']);
        $this->assertSame(1024, $w);
        $this->assertSame(512, $h);
    }

    public function test_small_image_is_not_upscaled(): void
    {
        $img = imagecreatetruecolor(300, 200);
        ob_start();
        imagejpeg($img);
        $jpg = (string) ob_get_clean();

        $out = (new ImageCompressor())->compress(base64_encode($jpg), 'image/jpeg');
        [$w, $h] = getimagesizefromstring(base64_decode($out['base64']));

        $this->assertSame([300, 200], [$w, $h]);
    }

    public function test_prescription_mode_uses_1536px_and_higher_quality_than_invoice_mode(): void
    {
        if (!function_exists('imagecreatetruecolor')) {
            $this->markTestSkipped('Ekstensi GD tidak aktif.');
        }

        $img = imagecreatetruecolor(2400, 1800);
        $ink = imagecolorallocate($img, 20, 30, 80);
        imageline($img, 0, 0, 2399, 1799, $ink);
        ob_start();
        imagepng($img);
        $pngBase64 = base64_encode((string) ob_get_clean());
        imagedestroy($img);

        $compressor = new ImageCompressor();
        $rxOut = $compressor->compressForMode($pngBase64, 'image/png', 'prescription_check');
        $invOut = $compressor->compressForMode($pngBase64, 'image/png', 'purchase_invoice');

        [$rxW, $rxH] = getimagesizefromstring(base64_decode($rxOut['base64']));
        [$invW, $invH] = getimagesizefromstring(base64_decode($invOut['base64']));

        $this->assertSame([1536, 1152], [$rxW, $rxH]);
        $this->assertSame([1024, 768], [$invW, $invH]);
        $this->assertGreaterThan($invOut['size_bytes'], $rxOut['size_bytes']);
    }
}
