<?php

namespace App\Http\Controllers;

use App\Exports\ReportExport;
use App\Models\Sale;
use App\Services\ReportAiInsightService;
use App\Services\ReportService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Maatwebsite\Excel\Facades\Excel;
use RuntimeException;

class ReportController extends Controller
{
    private function reportService(): ReportService
    {
        return app(ReportService::class);
    }

    public function index(Request $request)
    {
        return Inertia::render('Reports/Index', $this->reportService()->buildIndexPayload($request));
    }

    public function preview(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => ['nullable', 'string', 'in:sales,purchase,profit,stock,mutations'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date'],
            'medicine_id' => ['nullable', 'integer'],
        ]);

        $type = (string) ($validated['type'] ?? 'sales');
        $startDate = (string) ($validated['start_date'] ?? Carbon::now()->startOfMonth()->format('Y-m-d'));
        $endDate = (string) ($validated['end_date'] ?? Carbon::now()->endOfMonth()->format('Y-m-d'));

        $preview = $this->reportService()->buildExcelPreview(
            $type,
            $startDate,
            $endDate,
            $validated['medicine_id'] ?? null,
            15
        );

        return response()->json([
            'success' => true,
            'data' => $preview,
        ]);
    }

    public function export(Request $request)
    {
        $type = (string) $request->get('type', 'sales');
        $format = (string) $request->get('format', 'pdf');
        $startDate = (string) $request->get('start_date', Carbon::now()->startOfMonth()->format('Y-m-d'));
        $endDate = (string) $request->get('end_date', Carbon::now()->endOfMonth()->format('Y-m-d'));
        $medicineId = $request->get('medicine_id');

        $dataset = $this->reportService()->resolveExportDataset($type, $startDate, $endDate, $medicineId);
        $data = $dataset['data'];
        $title = $dataset['title'];

        if ($format === 'excel') {
            $fileName = 'Laporan_' . strtoupper($type) . '_' . date('Ymd') . '.xlsx';
            return Excel::download(new ReportExport($type, $data, $startDate, $endDate, $title), $fileName);
        }

        return view('reports.print', compact('type', 'data', 'startDate', 'endDate', 'title'));
    }

    public function aiInsight(Request $request, ReportAiInsightService $insightService): JsonResponse
    {
        $validated = $request->validate([
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
        ]);

        try {
            $insight = $insightService->analyzePeriod($validated['start_date'], $validated['end_date']);
            return response()->json(['success' => true, 'data' => $insight]);
        } catch (RuntimeException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 503);
        }
    }

    public function profitLoss(Request $request)
    {
        $startDate = (string) $request->input('start_date', date('Y-m-01'));
        $endDate = (string) $request->input('end_date', date('Y-m-t'));
        $service = $this->reportService();

        $sales = Sale::with('details.medicine')
            ->whereBetween('created_at', [$startDate . ' 00:00:00', $endDate . ' 23:59:59'])
            ->get();

        $totalRevenue = 0.0;
        $totalHPP = 0.0;
        foreach ($sales as $sale) {
            $totalRevenue += (float) $sale->total_amount;
            $totalHPP += $service->saleHpp($sale);
        }

        $grossProfit = $totalRevenue - $totalHPP;

        return Inertia::render('Reports/ProfitLoss', [
            'startDate' => $startDate,
            'endDate' => $endDate,
            'totalRevenue' => $totalRevenue,
            'totalHPP' => $totalHPP,
            'grossProfit' => $grossProfit,
            'profitMargin' => $totalRevenue > 0 ? round(($grossProfit / $totalRevenue) * 100, 2) : 0,
        ]);
    }

    private function generateStockLedger($medicineId, $startDate, $endDate): array
    {
        return $this->reportService()->generateStockLedger($medicineId, (string) $startDate, (string) $endDate);
    }
}
