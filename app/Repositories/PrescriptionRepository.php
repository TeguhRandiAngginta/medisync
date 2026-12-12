<?php

namespace App\Repositories;

use App\Models\Prescription;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class PrescriptionRepository
{
    public const VIEW_ACTIVE = 'active';
    public const VIEW_ARCHIVE = 'archive';
    public const VIEW_TRASH = 'trash';

    public function paginateByView(string $view, int $perPage = 25): LengthAwarePaginator
    {
        $trash = $view === self::VIEW_TRASH;

        return Prescription::with(['user:id,name', 'items.medicine'])
            ->when($trash, fn ($q) => $q->onlyTrashed())
            ->when($view === self::VIEW_ACTIVE, fn ($q) => $q->activeWindow())
            ->when($view === self::VIEW_ARCHIVE, fn ($q) => $q->archived())
            ->orderBy($trash ? 'deleted_at' : 'prescription_date', 'desc')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /** @return array{active:int, archive:int, trash:int} */
    public function counts(): array
    {
        return [
            'active'  => Prescription::activeWindow()->count(),
            'archive' => Prescription::archived()->count(),
            'trash'   => Prescription::onlyTrashed()->count(),
        ];
    }
}
