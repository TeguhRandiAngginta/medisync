<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePurchaseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Akses dibatasi middleware role di route.
    }

    public function rules(): array
    {
        return [
            'internal_receipt_number' => 'required|string|unique:purchases,internal_receipt_number',
            'invoice_number' => 'required|string|unique:purchases,invoice_number',
            'supplier_id' => 'required|exists:suppliers,id',
            'purchase_date' => 'required|date',
            'notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.medicine_id' => 'required|exists:medicines,id',
            'items.*.batch_number' => 'required|string|max:100',
            'items.*.expired_date' => 'required|date|after_or_equal:' . now()->addMonths(6)->format('Y-m-d'),
            'items.*.quantity' => 'required|integer|min:1|max:1000000',
            'items.*.uom' => 'required|string|max:50',
            'items.*.conversion_factor' => 'nullable|integer|min:1|max:100000',
            'items.*.purchase_price' => 'required|numeric|gt:0|max:999999999',
        ];
    }

    public function messages(): array
    {
        return [
            'invoice_number.unique' => 'Tindakan Ditolak: Nomor Faktur PBF ini sudah terdaftar atau masih berada di dalam Keranjang Sampah (Trash). Silakan gunakan nomor lain atau pulihkan faktur di menu Trash.',
        ];
    }
}
