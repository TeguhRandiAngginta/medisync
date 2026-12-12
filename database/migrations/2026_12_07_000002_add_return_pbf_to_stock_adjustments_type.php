<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('stock_adjustments')) {
            return;
        }

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE stock_adjustments DROP CONSTRAINT IF EXISTS stock_adjustments_type_check');
            DB::statement("ALTER TABLE stock_adjustments ADD CONSTRAINT stock_adjustments_type_check CHECK (type::text = ANY (ARRAY['DAMAGE'::text, 'EXPIRED'::text, 'LOST'::text, 'CORRECTION'::text, 'RETURN_PBF'::text]))");
            return;
        }

        Schema::table('stock_adjustments', function (Blueprint $table) {
            $table->string('type', 30)->change();
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('stock_adjustments')) {
            return;
        }

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE stock_adjustments DROP CONSTRAINT IF EXISTS stock_adjustments_type_check');
            DB::statement("ALTER TABLE stock_adjustments ADD CONSTRAINT stock_adjustments_type_check CHECK (type::text = ANY (ARRAY['DAMAGE'::text, 'EXPIRED'::text, 'LOST'::text, 'CORRECTION'::text]))");
        }
    }
};
