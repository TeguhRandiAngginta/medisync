<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('purchase_details', function (Blueprint $table) {
            // quantity & purchase_price tetap dalam SATUAN DASAR (stok/HPP); kolom ini menyimpan angka asli di faktur PBF.
            $table->string('uom', 50)->nullable()->after('expired_date');
            $table->unsignedInteger('conversion_factor')->default(1)->after('uom');
            $table->unsignedInteger('purchase_qty')->nullable()->after('conversion_factor');
            $table->decimal('purchase_unit_price', 15, 2)->nullable()->after('purchase_qty');
        });
    }

    public function down(): void
    {
        Schema::table('purchase_details', function (Blueprint $table) {
            $table->dropColumn(['uom', 'conversion_factor', 'purchase_qty', 'purchase_unit_price']);
        });
    }
};
