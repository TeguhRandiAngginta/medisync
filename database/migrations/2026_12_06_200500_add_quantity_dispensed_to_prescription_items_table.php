<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('prescription_items', function (Blueprint $table) {
            $table->unsignedInteger('quantity_dispensed')->default(0)->after('quantity');
        });

        // Resep lama yang sudah ditebus dianggap ditebus penuh (det).
        DB::statement(
            "UPDATE prescription_items SET quantity_dispensed = quantity
             WHERE prescription_id IN (SELECT id FROM prescriptions WHERE status = 'DISPENSED')"
        );

        Schema::table('prescriptions', function (Blueprint $table) {
            $table->index('prescription_date');
        });
    }

    public function down(): void
    {
        Schema::table('prescriptions', function (Blueprint $table) {
            $table->dropIndex(['prescription_date']);
        });

        Schema::table('prescription_items', function (Blueprint $table) {
            $table->dropColumn('quantity_dispensed');
        });
    }
};
