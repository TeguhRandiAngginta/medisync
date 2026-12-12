<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiDocumentExtraction extends Model
{
    public const STATUS_SUCCESS = 'success';
    public const STATUS_FAILED = 'failed';
    public const STATUS_VERIFIED = 'verified';

    protected $fillable = [
        'user_id',
        'mode',
        'model_name',
        'source_mime_type',
        'source_size_bytes',
        'status',
        'from_cache',
        'processing_time_ms',
        'confidence_score',
        'accuracy_score',
        'field_accuracies',
        'raw_ai_json',
        'matched_result_json',
        'final_verified_json',
        'error_message',
        'verified_at',
    ];

    protected $casts = [
        'source_size_bytes' => 'integer',
        'processing_time_ms' => 'integer',
        'from_cache' => 'boolean',
        'confidence_score' => 'float',
        'accuracy_score' => 'float',
        'field_accuracies' => 'array',
        'raw_ai_json' => 'array',
        'matched_result_json' => 'array',
        'final_verified_json' => 'array',
        'verified_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
