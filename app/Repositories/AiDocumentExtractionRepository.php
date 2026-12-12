<?php

namespace App\Repositories;

use App\Models\AiDocumentExtraction;

class AiDocumentExtractionRepository
{
    public function create(array $attributes): AiDocumentExtraction
    {
        return AiDocumentExtraction::create($attributes);
    }

    public function recordVerification(
        AiDocumentExtraction $extraction,
        array $finalVerifiedJson,
        float $accuracyScore,
        array $fieldAccuracies
    ): AiDocumentExtraction {
        $extraction->update([
            'status'              => AiDocumentExtraction::STATUS_VERIFIED,
            'final_verified_json' => $finalVerifiedJson,
            'accuracy_score'      => round($accuracyScore, 4),
            'field_accuracies'    => $fieldAccuracies,
            'verified_at'         => now(),
        ]);

        return $extraction->fresh();
    }
}
