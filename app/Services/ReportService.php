<?php

namespace App\Services;

use App\Models\Medicine;
use App\Models\Purchase;
use App\Models\PurchaseDetail;
use App\Models\Sale;
use App\Models\SaleDetail;
use App\Models\StockAdjustment;
use Carbon\Carbon;
use DateTime;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

class ReportService
{
    /**
     * @return array{0: string, 1: string}
     */
    public function resolvePeriodDates(string $period, ?string $startDate, ?string $endDate): array
    {
        if ($startDate && $endDate) {
            return [$startDate, $endDate];
        }

        return match ($period) {
            'daily' => [Carbon::today()->format('Y-m-d'), Carbon::today()->format('Y-m-d')],
            'weekly' => [Carbon::now()->startOfWeek()->format('Y-m-d'), Carbon::now()->endOfWeek()->format('Y-m-d')],
            'yearly' => [Carbon::now()->startOfYear()->format('Y-m-d'), Carbon::now()->endOfYear()->format('Y-m-d')],
            default => [Carbon::now()->startOfMonth()->format('Y-m-d'), Carbon::now()->endOfMonth()->format('Y-m-d')],
        };
    }

    /**
     * @return array<string, mixed>
     */
    public function buildIndexPayload(Request $request): array
    {
        $period = (string) $request->get('period', 'monthly');
        [$startDate, $endDate] = $this->resolvePeriodDates($period, $request->get('start_date'), $request->get('end_date'));
        $medicineId = $request->get('medicine_id');

        $rangeSales = fn () => Sale::whereBetween('sale_date', [$startDate . ' 00:00:00', $endDate . ' 23:59:59']);

        $totalSales = (float) $rangeSales()->sum('total_amount');
        $totalTransactions = $rangeSales()->count();
        $totalHpp = 0.0;

        $rangeSales()->with('details.medicine')->chunkById(500, function ($chunk) use (&$totalHpp) {
            foreach ($chunk as $sale) {
                $totalHpp += $this->saleHpp($sale);
            }
        });

        $salesList = $rangeSales()->with('user:id,name')
            ->orderBy('sale_date', 'desc')
            ->orderByDesc('id')
            ->paginate(25, ['*'], 'sales_page')
            ->withQueryString();

        $stockMutations = $this->paginateArray(
            $this->generateStockLedger($medicineId, $startDate, $endDate),
            25,
            'ledger_page'
        );

        $calDate = Carbon::parse($startDate);
        $calendarData = Sale::selectRaw('DATE(sale_date) as date, COUNT(id) as transactions, SUM(total_amount) as revenue')
            ->whereMonth('sale_date', $calDate->month)
            ->whereYear('sale_date', $calDate->year)
            ->groupBy('date')
            ->get()
            ->keyBy('date');

        $daySales = [];
        $day = $request->query('day');
        if (is_string($day)) {
            $parsed = DateTime::createFromFormat('Y-m-d', $day);
            if ($parsed && $parsed->format('Y-m-d') === $day) {
                $daySales = Sale::with('user:id,name')
                    ->whereBetween('sale_date', [$day . ' 00:00:00', $day . ' 23:59:59'])
                    ->orderByDesc('sale_date')
                    ->orderByDesc('id')
                    ->limit(200)
                    ->get();
            }
        }

        return [
            'filters' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
                'period' => $period,
                'medicine_id' => $medicineId,
            ],
            'summary' => [
                'total_sales' => $totalSales,
                'total_hpp' => $totalHpp,
                'profit' => $totalSales - $totalHpp,
                'total_transactions' => $totalTransactions,
                'low_stock' => Medicine::lowStock()->count(),
            ],
            'salesList' => $salesList,
            'calendarData' => $calendarData,
            'daySales' => $daySales,
            'stockMutations' => $stockMutations,
            'medicinesList' => Medicine::where('is_active', true)->select('id', 'name', 'sku', 'stock', 'base_unit')->get(),
            'calendarMonth' => $calDate->format('Y-m-d'),
        ];
    }

    public function saleHpp(Sale $sale): float
    {
        $hpp = 0.0;
        foreach ($sale->details as $detail) {
            $unit = $detail->purchase_price > 0
                ? (float) $detail->purchase_price
                : (float) ($detail->medicine->purchase_price ?? 0);
            $hpp += $detail->quantity * $unit;
        }

        return $hpp;
    }

    /**
     * @return array{title: string, data: mixed}
     */
    public function resolveExportDataset(string $type, string $startDate, string $endDate, mixed $medicineId = null): array
    {
        return match ($type) {
            'purchase' => [
                'title' => 'Laporan Pembelian & Supplier',
                'data' => Purchase::with(['user:id,name', 'supplier'])
                    ->whereBetween('purchase_date', [$startDate, $endDate])
                    ->orderBy('purchase_date', 'desc')
                    ->get(),
            ],
            'profit' => [
                'title' => 'Laporan Laba Rugi & HPP',
                'data' => Sale::with(['details.medicine'])
                    ->whereBetween('sale_date', [$startDate . ' 00:00:00', $endDate . ' 23:59:59'])
                    ->orderBy('sale_date', 'desc')
                    ->get()
                    ->each(fn ($sale) => $sale->hpp = $this->saleHpp($sale)),
            ],
            'stock' => [
                'title' => 'Laporan Stok Kritis',
                'data' => Medicine::with('category')->lowStock()->orderBy('name')->get(),
            ],
            'mutations' => [
                'title' => 'Laporan Mutasi & Kartu Stok Obat',
                'data' => $this->generateStockLedger($medicineId, $startDate, $endDate),
            ],
            default => [
                'title' => 'Laporan Penjualan (Omzet & Struk)',
                'data' => Sale::with(['user:id,name', 'details.medicine'])
                    ->whereBetween('sale_date', [$startDate . ' 00:00:00', $endDate . ' 23:59:59'])
                    ->orderBy('sale_date', 'desc')
                    ->get(),
            ],
        };
    }

    /**
     * Bangun pratinjau tabel bergaya spreadsheet (hingga $limit baris pertama) sebelum mengunduh Excel.
     *
     * @return array<string, mixed>
     */
    public function buildExcelPreview(string $type, string $startDate, string $endDate, mixed $medicineId = null, int $limit = 15): array
    {
        $dataset = $this->resolveExportDataset($type, $startDate, $endDate, $medicineId);
        $collection = collect($dataset['data']);
        $totalRows = $collection->count();
        $slice = $collection->take($limit);

        $fmtRp = static fn (float $n): string => 'Rp ' . number_format($n, 0, ',', '.');

        [$columns, $alignments, $rows] = match ($type) {
            'purchase' => [
                ['Tanggal Beli', 'No. Faktur', 'Supplier', 'Apoteker', 'Total Pembelian'],
                ['left', 'left', 'left', 'left', 'right'],
                $slice->map(fn ($item) => [
                    (string) $item->purchase_date,
                    (string) $item->invoice_number,
                    (string) ($item->supplier->name ?? '-'),
                    (string) ($item->user->name ?? '-'),
                    $fmtRp((float) $item->total_amount),
                ])->values()->all(),
            ],
            'profit' => [
                ['Waktu', 'No. Invoice', 'Omzet', 'HPP', 'Laba Bersih'],
                ['left', 'left', 'right', 'right', 'right'],
                $slice->map(function ($item) use ($fmtRp) {
                    $hpp = (float) ($item->hpp ?? 0);
                    return [
                        (string) $item->sale_date,
                        (string) $item->invoice_number,
                        $fmtRp((float) $item->total_amount),
                        $fmtRp($hpp),
                        $fmtRp((float) $item->total_amount - $hpp),
                    ];
                })->values()->all(),
            ],
            'stock' => [
                ['SKU / Kode', 'Nama Obat', 'Kategori', 'Stok Tersisa', 'Batas Minimum'],
                ['left', 'left', 'left', 'right', 'right'],
                $slice->map(fn ($item) => [
                    (string) $item->sku,
                    (string) $item->name,
                    (string) ($item->category->name ?? '-'),
                    "{$item->stock} {$item->base_unit}",
                    "{$item->min_stock} {$item->base_unit}",
                ])->values()->all(),
            ],
            'mutations' => [
                ['Waktu', 'Obat (SKU)', 'Tipe', 'Jumlah', 'Referensi', 'Keterangan', 'Saldo Sebelum', 'Saldo Sesudah'],
                ['left', 'left', 'center', 'right', 'left', 'left', 'right', 'right'],
                $slice->map(fn ($item) => [
                    Carbon::parse($item['date'])->format('Y-m-d H:i'),
                    "{$item['medicine_name']} ({$item['sku']})",
                    (string) $item['type'],
                    ($item['type'] === 'IN' ? '+' : '-') . $item['quantity'],
                    (string) $item['reference'],
                    (string) $item['description'],
                    (string) $item['balance_before'],
                    (string) $item['balance'],
                ])->values()->all(),
            ],
            default => [
                ['Waktu', 'No. Invoice', 'Kasir', 'Metode', 'Total Transaksi'],
                ['left', 'left', 'left', 'center', 'right'],
                $slice->map(fn ($item) => [
                    (string) $item->sale_date,
                    (string) $item->invoice_number,
                    (string) ($item->user->name ?? '-'),
                    strtoupper((string) $item->payment_method),
                    $fmtRp((float) $item->total_amount),
                ])->values()->all(),
            ],
        };

        return [
            'type' => $type,
            'title' => $dataset['title'],
            'period_label' => $type === 'stock' ? 'Stok Aktif Saat Ini' : "{$startDate} s/d {$endDate}",
            'total_rows' => $totalRows,
            'preview_limit' => $limit,
            'columns' => $columns,
            'alignments' => $alignments,
            'rows' => $rows,
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function generateStockLedger(mixed $medicineId, string $startDate, string $endDate): array
    {
        $from = Carbon::parse($startDate)->startOfDay();
        $to = Carbon::parse($endDate)->endOfDay();
        $rows = collect();

        $purchases = PurchaseDetail::with(['purchase.supplier'])
            ->whereHas('purchase', fn ($q) => $q->whereBetween('purchase_date', [$from->toDateString(), $to->toDateString()]))
            ->when($medicineId, fn ($q) => $q->where('medicine_id', $medicineId))
            ->get();

        foreach ($purchases as $item) {
            $rows->push([
                'at' => Carbon::parse($item->purchase->purchase_date)->startOfDay(),
                'medicine_id' => $item->medicine_id,
                'type' => 'IN',
                'reference' => $item->purchase->invoice_number,
                'description' => 'Pembelian dari Supplier: ' . ($item->purchase->supplier->name ?? 'PBF'),
                'quantity' => (int) $item->quantity,
                'uom' => $item->uom ?? null,
            ]);
        }

        $sales = SaleDetail::with(['sale.user:id,name'])
            ->whereHas('sale', fn ($q) => $q->whereBetween('sale_date', [$from, $to]))
            ->when($medicineId, fn ($q) => $q->where('medicine_id', $medicineId))
            ->get();

        foreach ($sales as $item) {
            $rows->push([
                'at' => Carbon::parse($item->sale->sale_date),
                'medicine_id' => $item->medicine_id,
                'type' => 'OUT',
                'reference' => $item->sale->invoice_number,
                'description' => 'Penjualan Kasir (Operator: ' . ($item->sale->user->name ?? 'Kasir') . ')',
                'quantity' => (int) $item->quantity,
                'uom' => null,
            ]);
        }

        $adjustments = StockAdjustment::with(['productBatch' => fn ($q) => $q->withTrashed()])
            ->whereBetween('created_at', [$from, $to])
            ->where('difference', '!=', 0)
            ->when($medicineId, fn ($q) => $q->where('medicine_id', $medicineId))
            ->get();

        foreach ($adjustments as $adj) {
            $rows->push([
                'at' => Carbon::parse($adj->created_at),
                'medicine_id' => $adj->medicine_id,
                'type' => $adj->difference > 0 ? 'IN' : 'OUT',
                'reference' => 'OPN-' . str_pad((string) $adj->id, 5, '0', STR_PAD_LEFT),
                'description' => "Stock Opname {$adj->type} (Batch: " . ($adj->productBatch->batch_number ?? '-') . ", sistem {$adj->system_stock} → fisik {$adj->actual_stock})",
                'quantity' => abs((int) $adj->difference),
                'uom' => null,
            ]);
        }

        if ($rows->isEmpty()) {
            return [];
        }

        $medicineIds = $rows->pluck('medicine_id')->unique()->values();
        $medicines = Medicine::withTrashed()->whereIn('id', $medicineIds)->get()->keyBy('id');
        $opening = $this->openingBalances($medicineIds->all(), $from);

        $balances = [];
        $ledger = $rows
            ->map(function ($r, $i) {
                $r['seq'] = $i;
                return $r;
            })
            ->sortBy([['at', 'asc'], ['seq', 'asc']])
            ->map(function ($r) use ($medicines, $opening, &$balances) {
                $id = $r['medicine_id'];
                $before = $balances[$id] ?? ($opening[$id] ?? 0);
                $after = $before + ($r['type'] === 'IN' ? $r['quantity'] : -$r['quantity']);
                $balances[$id] = $after;
                $medicine = $medicines->get($id);

                return [
                    'date' => $r['at']->toIso8601String(),
                    'medicine_id' => $id,
                    'medicine_name' => $medicine->name ?? 'Obat',
                    'sku' => $medicine->sku ?? '-',
                    'type' => $r['type'],
                    'reference' => $r['reference'],
                    'description' => $r['description'],
                    'quantity' => $r['quantity'],
                    'uom' => $r['uom'] ?? ($medicine->base_unit ?? 'Tablet'),
                    'balance_before' => $before,
                    'balance' => $after,
                ];
            });

        return $ledger->reverse()->values()->all();
    }

    /**
     * @return array<int, int>
     */
    private function openingBalances(array $medicineIds, Carbon $before): array
    {
        $bought = PurchaseDetail::whereIn('medicine_id', $medicineIds)
            ->whereHas('purchase', fn ($q) => $q->where('purchase_date', '<', $before->toDateString()))
            ->selectRaw('medicine_id, SUM(quantity) as qty')
            ->groupBy('medicine_id')
            ->pluck('qty', 'medicine_id');

        $sold = SaleDetail::whereIn('medicine_id', $medicineIds)
            ->whereHas('sale', fn ($q) => $q->where('sale_date', '<', $before))
            ->selectRaw('medicine_id, SUM(quantity) as qty')
            ->groupBy('medicine_id')
            ->pluck('qty', 'medicine_id');

        $adjusted = StockAdjustment::whereIn('medicine_id', $medicineIds)
            ->where('created_at', '<', $before)
            ->selectRaw('medicine_id, SUM(difference) as qty')
            ->groupBy('medicine_id')
            ->pluck('qty', 'medicine_id');

        $result = [];
        foreach ($medicineIds as $id) {
            $result[$id] = (int) ($bought[$id] ?? 0) - (int) ($sold[$id] ?? 0) + (int) ($adjusted[$id] ?? 0);
        }

        return $result;
    }

    private function paginateArray(array $items, int $perPage, string $pageName): LengthAwarePaginator
    {
        $page = max(1, (int) request()->input($pageName, 1));

        return (new LengthAwarePaginator(
            array_slice($items, ($page - 1) * $perPage, $perPage),
            count($items),
            $perPage,
            $page,
            ['path' => request()->url(), 'pageName' => $pageName]
        ))->withQueryString();
    }
}
