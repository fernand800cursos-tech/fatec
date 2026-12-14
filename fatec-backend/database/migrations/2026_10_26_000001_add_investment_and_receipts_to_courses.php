<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            $table->boolean('is_free')->default(true);
            $table->decimal('investment_amount', 10, 2)->default(0);
            $table->string('bank_name', 120)->nullable();
            $table->string('bank_account_type', 80)->nullable();
            $table->string('bank_account_number', 80)->nullable();
            $table->string('bank_account_holder', 180)->nullable();
            $table->text('payment_instructions')->nullable();
            $table->string('whatsapp_group_url', 500)->nullable();
        });

        Schema::table('course_registrations', function (Blueprint $table) {
            // Nullable para conservar las inscripciones anteriores.
            $table->string('church', 180)->nullable();
            $table->string('receipt_path')->nullable();
            $table->string('receipt_mime', 80)->nullable();
            // Se conserva la inversión vigente al momento de inscribirse.
            $table->decimal('investment_amount', 10, 2)->default(0);
            $table->string('payment_status', 30)->default('no_aplica');
        });
    }

    public function down(): void
    {
        Schema::table('course_registrations', function (Blueprint $table) {
            $table->dropColumn([
                'church', 'receipt_path', 'receipt_mime',
                'investment_amount', 'payment_status',
            ]);
        });

        Schema::table('courses', function (Blueprint $table) {
            $table->dropColumn([
                'is_free', 'investment_amount', 'bank_name',
                'bank_account_type', 'bank_account_number',
                'bank_account_holder', 'payment_instructions',
                'whatsapp_group_url',
            ]);
        });
    }
};
