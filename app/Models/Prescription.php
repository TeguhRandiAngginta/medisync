<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Prescription extends Model
{
    use SoftDeletes;
    protected $fillable = [
        'prescription_number', 'patient_name', 'doctor_name', 'prescription_date',
        'status', 'notes', 'attachment', 'user_id'
    ];

    public function items()
    {
        return $this->hasMany(PrescriptionItem::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public static function activeSince(): string
    {
        return now()->subDays(config('medisync.prescription_active_days'))->toDateString();
    }

    /** Resep dalam jendela tampilan aktif (default 90 hari terakhir). */
    public function scopeActiveWindow(Builder $query): Builder
    {
        return $query->whereDate('prescription_date', '>=', self::activeSince());
    }

    /** Resep di luar jendela aktif; tetap tersimpan selama masa retensi. */
    public function scopeArchived(Builder $query): Builder
    {
        return $query->whereDate('prescription_date', '<', self::activeSince());
    }

    public function getRetentionUntilAttribute(): string
    {
        return $this->prescription_date
            ->copy()
            ->addYears(config('medisync.prescription_retention_years'))
            ->toDateString();
    }

    protected function casts(): array
    {
        return ['prescription_date' => 'date:Y-m-d'];
    }
}
