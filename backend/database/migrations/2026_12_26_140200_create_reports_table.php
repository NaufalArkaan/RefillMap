<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained('users')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
            $table->foreignId('refill_point_id')
                ->constrained('refill_points')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
            $table->enum('report_type', [
                'not_operating',
                'damaged_facility',
                'incorrect_information',
                'unavailable_water',
                'other',
            ]);
            $table->text('description');
            $table->string('photo', 255)->nullable();
            $table->enum('status', [
                'pending',
                'in_progress',
                'resolved',
                'rejected',
            ])->default('pending')->index();
            $table->text('admin_note')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status'], 'reports_user_status_index');
            $table->index(['refill_point_id', 'status'], 'reports_point_status_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
