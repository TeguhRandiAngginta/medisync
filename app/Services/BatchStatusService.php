<?php

namespace App\Services;

use Illuminate\Support\Carbon;

class BatchStatusService
{
    public const EXPIRED = 'EXPIRED';
    public const BLOCKED = 'BLOCKED';
    public const WARNING = 'WARNING';
    public const SAFE = 'AMAN';

    public static function minSellableDays(): int
    {
        return (int) config('medisync.min_sellable_days', 30);
    }

    public static function warningDays(): int
    {
        return (int) config('medisync.warning_days', 90);
    }

    /** Batch layak jual hanya jika expired_date > tanggal ini (hari ini + min_sellable_days). */
    public static function sellableAfterDate(): string
    {
        return Carbon::today()->addDays(self::minSellableDays())->toDateString();
    }

    public static function daysLeft(string|\DateTimeInterface $expiredDate): int
    {
        return (int) Carbon::today()->diffInDays(Carbon::parse($expiredDate)->startOfDay(), false);
    }

    public static function statusFor(string|\DateTimeInterface $expiredDate): string
    {
        $days = self::daysLeft($expiredDate);

        return match (true) {
            $days < 0 => self::EXPIRED,
            $days <= self::minSellableDays() => self::BLOCKED,
            $days <= self::warningDays() => self::WARNING,
            default => self::SAFE,
        };
    }

    public static function isQuarantinable(string $status): bool
    {
        return in_array($status, [self::EXPIRED, self::BLOCKED], true);
    }
}
