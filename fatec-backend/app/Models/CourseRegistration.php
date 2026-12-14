<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class CourseRegistration extends Model
{
    protected $fillable = [
        'course_id',
        'name',
        'email',
        'phone',
        'church',
        'investment_amount',
        'payment_status',
    ];

    protected $hidden = ['receipt_path', 'receipt_mime'];

    protected $appends = ['has_receipt'];

    protected function casts(): array
    {
        return ['investment_amount' => 'decimal:2'];
    }

    public function getHasReceiptAttribute(): bool
    {
        return filled($this->receipt_path);
    }

    protected static function booted(): void
    {
        static::deleted(function (CourseRegistration $registration) {
            $path = $registration->receipt_path;
            DB::afterCommit(fn () => self::deleteReceiptFile($path));
        });
    }

    public static function deleteReceiptFile(?string $path): void
    {
        if (!$path) return;

        try {
            if (!Storage::disk('local')->delete($path)) {
                report(new \RuntimeException('No se pudo eliminar un comprobante de curso.'));
            }
        } catch (\Throwable $exception) {
            report($exception);
        }
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }
}