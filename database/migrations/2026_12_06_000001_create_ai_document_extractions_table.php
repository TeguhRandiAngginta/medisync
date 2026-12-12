<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_document_extractions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('mode', 50)->index(); // prescription_check | purchase_invoice
            $table->string('model_name', 100);
            $table->string('source_mime_type', 50)->nullable();
            $table->unsignedInteger('source_size_bytes')->nullable();
            $table->string('status', 30)->default('success')->index(); // success | failed | verified
            $table->unsignedInteger('processing_time_ms')->default(0);
            $table->decimal('confidence_score', 5, 4)->nullable();
            $table->decimal('accuracy_score', 5, 4)->nullable();
            $table->json('field_accuracies')->nullable();
            $table->json('raw_ai_json')->nullable();
            $table->json('matched_result_json')->nullable();
            $table->json('final_verified_json')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();

            $table->index(['mode', 'created_at']);
            $table->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_document_extractions');
    }
};
