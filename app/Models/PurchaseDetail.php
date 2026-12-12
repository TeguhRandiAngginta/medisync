<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class PurchaseDetail extends Model
{
    use SoftDeletes;
    
    protected $fillable = [
        'purchase_id', 'medicine_id', 'batch_number', 
        'expired_date', 'quantity', 'purchase_price', 'subtotal',
        'uom', 'conversion_factor', 'purchase_qty', 'purchase_unit_price',
    ];

    protected $casts = [
        'expired_date' => 'date',
    ];

    public function purchase()
    {
        return $this->belongsTo(Purchase::class);
    }

    public function medicine()
    {
        return $this->belongsTo(Medicine::class);
    }
}