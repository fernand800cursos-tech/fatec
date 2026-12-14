<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organization_events', function (Blueprint $table) {
            $table->id();

            $table->string('title', 180);
            $table->text('description');

            $table->date('start_date');
            $table->date('end_date');

            $table->string('schedule', 255);
            $table->string('location', 255)->nullable();

            $table->string('image_path')->nullable();
            $table->string('video_url', 2048)->nullable();

            $table->boolean('is_published')->default(false);

            $table->timestamps();

            $table->index(['is_published', 'start_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('organization_events');
    }
};