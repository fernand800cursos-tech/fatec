<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class GalleryPhoto extends Model
{
    protected $fillable = [
        'caption',
    ];

    protected $hidden = [
        'path',
    ];

    protected $appends = [
        'image_url',
    ];

    public function album(): BelongsTo
    {
        return $this->belongsTo(
            GalleryAlbum::class,
            'gallery_album_id'
        );
    }

    public function getImageUrlAttribute(): string
    {
        return url(
            Storage::disk('public')->url($this->path)
        );
    }

    public static function deleteImageFile(?string $path): void
    {
        if (!$path) {
            return;
        }

        try {
            $disk = Storage::disk('public');

            if ($disk->exists($path) && !$disk->delete($path)) {
                report(
                    new \RuntimeException(
                        'No se pudo eliminar una fotografía de la galería.'
                    )
                );
            }
        } catch (\Throwable $exception) {
            report($exception);
        }
    }
}