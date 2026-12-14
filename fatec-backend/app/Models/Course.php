<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class Course extends Model
{
    protected $fillable = [
        'is_free',
        'investment_amount',
        'bank_name',
        'bank_account_type',
        'bank_account_number',
        'bank_account_holder',
        'payment_instructions',
        'whatsapp_group_url',
        'title',
        'description',
        'modality',
        'start_date',
        'end_date',
        'schedule',
        'capacity',
        'is_published',
        'registration_enabled',
        'registration_start_date',
        'registration_end_date',
    ];

    protected $hidden = ['image_path'];

    protected $appends = ['image_url'];

    protected function casts(): array
    {
        return [
            'is_free' => 'boolean',
            'investment_amount' => 'decimal:2',
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'registration_start_date' => 'date:Y-m-d',
            'registration_end_date' => 'date:Y-m-d',
            'capacity' => 'integer',
            'is_published' => 'boolean',
            'registration_enabled' => 'boolean',
        ];
    }

    public function getImageUrlAttribute(): ?string
    {
        if (!$this->image_path) {
            return null;
        }

        return url(Storage::disk('public')->url($this->image_path));
    }

    protected static function booted(): void
    {
        static::deleted(function (Course $course) {
            $path = $course->image_path;

            DB::afterCommit(function () use ($path) {
                self::deleteImageFile($path);
            });
        });
    }

    public static function deleteImageFile(?string $path): void
    {
        if (!$path) {
            return;
        }

        try {
            if (!Storage::disk('public')->delete($path)) {
                report(new \RuntimeException(
                    'No se pudo eliminar una imagen de curso.'
                ));
            }
        } catch (\Throwable $exception) {
            report($exception);
        }
    }
}