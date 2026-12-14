<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('course_registrations', function (Blueprint $table) {
            $table->id();

            $table->foreignId('course_id')
                ->constrained('courses')
                ->restrictOnDelete();

            $table->string('name', 150);
            $table->string('email', 254);
            $table->string('phone', 30)->nullable();

            $table->timestamps();

            $table->unique(
                ['course_id', 'email'],
                'course_registration_email_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('course_registrations');
    }
};