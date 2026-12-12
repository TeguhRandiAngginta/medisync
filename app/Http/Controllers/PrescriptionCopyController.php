<?php

namespace App\Http\Controllers;

use App\Models\Prescription;
use App\Services\PrescriptionCopyService;

class PrescriptionCopyController extends Controller
{
    public function __invoke(Prescription $prescription, PrescriptionCopyService $service)
    {
        return $service->render($prescription);
    }
}
