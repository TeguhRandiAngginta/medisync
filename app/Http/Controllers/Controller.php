<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

abstract class Controller
{
    /**
     * Pesan aman untuk klien: pesan bisnis (exception yang sengaja dilempar aplikasi) diteruskan,
     * sedangkan error sistem/DB (QueryException, dll.) hanya dicatat ke log dan diganti pesan generik.
     */
    protected function safeMessage(Throwable $e): string
    {
        $passThrough = [\Exception::class, \InvalidArgumentException::class, \RuntimeException::class, \DomainException::class];

        if ($e instanceof ValidationException || in_array($e::class, $passThrough, true)) {
            return $e->getMessage();
        }

        Log::error(class_basename($e) . ': ' . $e->getMessage(), ['file' => $e->getFile(), 'line' => $e->getLine()]);

        return 'Terjadi kesalahan pada server. Silakan coba lagi atau hubungi administrator.';
    }
}
