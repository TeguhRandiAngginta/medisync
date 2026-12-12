<?php

namespace App\Http\Requests;

use App\Repositories\PrescriptionRepository;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PrescriptionIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'view'    => ['nullable', Rule::in([
                PrescriptionRepository::VIEW_ACTIVE,
                PrescriptionRepository::VIEW_ARCHIVE,
                PrescriptionRepository::VIEW_TRASH,
            ])],
            'trashed' => ['nullable', 'boolean'],
            'page'    => ['nullable', 'integer', 'min:1'],
        ];
    }

    /** Parameter lama `trashed=1` tetap dipetakan ke tab trash. */
    public function view(): string
    {
        if ($this->boolean('trashed')) {
            return PrescriptionRepository::VIEW_TRASH;
        }

        return $this->input('view', PrescriptionRepository::VIEW_ACTIVE);
    }
}
