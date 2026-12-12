<?php

namespace App\Http\Requests;

use App\Models\AiDocumentExtraction;
use Illuminate\Foundation\Http\FormRequest;

class VerifyDocumentExtractionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (!$user) {
            return false;
        }

        $roleSlug = $user->role?->slug ?? '';
        if (in_array($roleSlug, ['superadmin', 'apoteker'], true)) {
            return true;
        }

        /** @var AiDocumentExtraction|null $extraction */
        $extraction = $this->route('extraction');

        return $extraction !== null && (int) $extraction->user_id === (int) $user->id;
    }

    public function rules(): array
    {
        return [
            'final_verified_json' => ['required', 'array', 'max:50'],
            'final_verified_json.*' => ['nullable'],
            'final_verified_json.items' => ['sometimes', 'array', 'max:100'],
        ];
    }
}
