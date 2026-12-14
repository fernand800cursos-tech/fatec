<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('courses', function (Blueprint $table) {
            $table->id();

            $table->string('title', 180);
            $table->text('description');

            $table->date('start_date');
            $table->date('end_date');

            $table->string('schedule', 255);

            $table->unsignedInteger('capacity')->nullable();

            $table->boolean('is_published')->default(false);
            $table->boolean('registration_enabled')->default(false);

            $table->date('registration_start_date')->nullable();
            $table->date('registration_end_date')->nullable();

            $table->timestamps();

            $table->index(['is_published', 'start_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};