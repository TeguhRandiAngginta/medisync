<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_document_extractions', function (Blueprint $table) {
            $table->boolean('from_cache')->default(false)->after('status')->index();
        });
    }

    public function down(): void
    {
        Schema::table('ai_document_extractions', function (Blueprint $table) {
            $table->dropColumn('from_cache');
        });
    }
};
