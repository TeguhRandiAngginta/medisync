<?php

namespace App\Http\Requests;

use App\Services\AI\ExtractionSchemas;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DocumentExtractionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $roleSlug = $this->user()?->role?->slug ?? '';
        $mode = (string) $this->input('mode');

        if ($mode === ExtractionSchemas::MODE_PURCHASE_INVOICE) {
            return in_array($roleSlug, ['superadmin', 'apoteker'], true);
        }

        return in_array($roleSlug, ['superadmin', 'apoteker', 'kasir'], true);
    }

    public function rules(): array
    {
        $allowedModels = (array) config('services.ollama.allowed_vision_models', ['qwen2.5vl:3b', 'qwen2.5vl:7b']);

        return [
            'mode'           => ['required', 'string', Rule::in(ExtractionSchemas::supportedModes())],
            'model'          => ['nullable', 'string', Rule::in($allowedModels)],
            'force_refresh'  => ['sometimes', 'boolean'],
            'document_image' => ['required_without:image_base64', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'image_base64'   => ['required_without:document_image', 'string', 'max:7500000'],
            'mime_type'      => ['required_with:image_base64', 'string', Rule::in(['image/jpeg', 'image/png', 'image/webp'])],
        ];
    }

    /**
     * @return array{base64: string, mime_type: string}
     */
    public function resolveImagePayload(): array
    {
        if ($this->hasFile('document_image')) {
            $file = $this->file('document_image');
            return [
                'base64'    => base64_encode((string) file_get_contents($file->getPathname())),
                'mime_type' => (string) ($file->getMimeType() ?: $file->getClientMimeType()),
            ];
        }

        return [
            'base64'    => (string) $this->input('image_base64'),
            'mime_type' => (string) $this->input('mime_type'),
        ];
    }
}
