<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Prescription;
use Barryvdh\DomPDF\Facade\Pdf;

class PrescriptionCopyService
{
    private const LABELS = [
        PrescriptionDispensingService::FULL    => 'det',
        PrescriptionDispensingService::PARTIAL => 'det',
        PrescriptionDispensingService::NONE    => 'nedet',
    ];

    public function __construct(private PrescriptionDispensingService $dispensing)
    {
    }

    public function render(Prescription $prescription)
    {
        $prescription->load(['user', 'items' => fn ($q) => $q->with(['medicine' => fn ($m) => $m->withTrashed()])]);

        $lines = $prescription->items->map(fn ($item) => [
            'name'      => $item->medicine->name ?? '-',
            'unit'      => $item->medicine->base_unit ?? '',
            'quantity'  => $item->quantity,
            'dispensed' => $item->quantity_dispensed,
            'signa'     => $item->signa,
            'mark'      => $this->markLabel($this->dispensing->itemMark($item), $item->quantity_dispensed),
        ]);

        $summary = $this->dispensing->prescriptionMark($prescription);

        $pdf = Pdf::loadView('pdf.prescription-copy', [
            'prescription' => $prescription,
            'lines'        => $lines,
            'summary'      => $this->summaryLabel($summary),
            'pharmacy'     => config('medisync.pharmacy'),
            'printedBy'    => auth()->user()->name ?? '-',
            'printedAt'    => now()->format('d/m/Y H:i'),
        ])->setPaper('a5', 'portrait');

        AuditLog::record(
            'resep',
            'PRINT',
            "Mencetak copy resep No: {$prescription->prescription_number} (status {$this->summaryLabel($summary)})."
        );

        return $pdf->stream('COPY-' . $prescription->prescription_number . '.pdf', [
            'Content-Type'  => 'application/pdf',
            'Cache-Control' => 'private, max-age=0, must-revalidate',
        ]);
    }

    private function markLabel(string $mark, int $dispensed): string
    {
        return $mark === PrescriptionDispensingService::PARTIAL
            ? 'det ' . $dispensed
            : self::LABELS[$mark];
    }

    private function summaryLabel(string $mark): string
    {
        return $mark === PrescriptionDispensingService::PARTIAL ? 'det sebagian' : self::LABELS[$mark];
    }
}
