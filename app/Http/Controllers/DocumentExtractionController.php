<?php

namespace App\Http\Controllers;

use App\Http\Requests\DocumentExtractionRequest;
use App\Http\Requests\VerifyDocumentExtractionRequest;
use App\Models\AiDocumentExtraction;
use App\Services\DocumentExtractionService;
use Illuminate\Http\JsonResponse;
use InvalidArgumentException;
use Throwable;

class DocumentExtractionController extends Controller
{
    public function __construct(
        private readonly DocumentExtractionService $extractionService
    ) {}

    public function extract(DocumentExtractionRequest $request): JsonResponse
    {
        try {
            $image = $request->resolveImagePayload();
            $result = $this->extractionService->extract(
                (string) $request->validated('mode'),
                $image['base64'],
                $image['mime_type'],
                $request->user()?->id,
                $request->validated('model'),
                $request->boolean('force_refresh')
            );

            return response()->json([
                'success' => true,
                'data'    => $result,
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'message' => $this->safeMessage($e),
            ], 422);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $this->safeMessage($e),
            ], 502);
        }
    }

    public function verify(VerifyDocumentExtractionRequest $request, AiDocumentExtraction $extraction): JsonResponse
    {
        if ($extraction->status === AiDocumentExtraction::STATUS_VERIFIED) {
            return response()->json([
                'success' => false,
                'message' => 'Ekstraksi ini sudah diverifikasi dan tidak dapat diverifikasi ulang.',
            ], 409);
        }

        $updated = $this->extractionService->recordHumanVerification(
            $extraction,
            (array) $request->validated('final_verified_json')
        );

        return response()->json([
            'success' => true,
            'data'    => [
                'extraction_id'    => $updated->id,
                'status'           => $updated->status,
                'accuracy_score'   => $updated->accuracy_score,
                'field_accuracies' => $updated->field_accuracies,
                'verified_at'      => $updated->verified_at?->toISOString(),
            ],
        ]);
    }
}
