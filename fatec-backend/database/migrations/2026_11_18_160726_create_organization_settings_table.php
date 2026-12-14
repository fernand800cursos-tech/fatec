<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organization_settings', function (Blueprint $table) {
            $table->id();

            $table->string('name', 180);

            $table->text('about')->nullable();
            $table->text('mission')->nullable();
            $table->text('vision')->nullable();

            $table->string('email', 254)->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('whatsapp', 15)->nullable();

            $table->string('address', 500)->nullable();
            $table->string('office_hours', 255)->nullable();

            $table->timestamps();
        });

        // Un único registro para la información de FATEC.
        DB::table('organization_settings')->insert([
            'id' => 1,
            'name' => 'FATEC — Faro Teológico en Contexto',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('organization_settings');
    }
};