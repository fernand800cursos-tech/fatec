<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class OrganizationEvent extends Model
{
    protected $fillable = [
        'title',
        'description',
        'start_date',
        'end_date',
        'schedule',
        'location',
        'video_url',
        'is_published',
    ];

    protected $hidden = [
        'image_path',
    ];

    protected $appends = [
        'image_url',
        'video_embed_url',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'is_published' => 'boolean',
        ];
    }

    public function getImageUrlAttribute(): ?string
    {
        if (!$this->image_path) {
            return null;
        }

        return url(
            Storage::disk('public')->url($this->image_path)
        );
    }

    public function getVideoEmbedUrlAttribute(): ?string
    {
        return self::videoEmbedUrl($this->video_url);
    }

    public static function videoEmbedUrl(?string $url): ?string
    {
        if (!$url) {
            return null;
        }

        $url = trim($url);

        if (!filter_var($url, FILTER_VALIDATE_URL)) {
            return null;
        }

        $parts = parse_url($url);

        if (!is_array($parts)) {
            return null;
        }

        $scheme = strtolower($parts['scheme'] ?? '');
        $host = strtolower($parts['host'] ?? '');
        $path = $parts['path'] ?? '/';

        // Solo se permiten enlaces HTTPS sin credenciales.
        if (
            $scheme !== 'https'
            || isset($parts['user'])
            || isset($parts['pass'])
            || (
                isset($parts['port'])
                && $parts['port'] !== 443
            )
        ) {
            return null;
        }

        $query = [];

        parse_str(
            $parts['query'] ?? '',
            $query
        );

        /*
         * YouTube: enlaces cortos.
         * https://youtu.be/VIDEO_ID
         */
        if (in_array($host, ['youtu.be', 'www.youtu.be'], true)) {
            if (
                preg_match(
                    '~^/([A-Za-z0-9_-]{11})/?$~',
                    $path,
                    $matches
                )
            ) {
                return 'https://www.youtube.com/embed/'
                    . $matches[1];
            }

            return null;
        }

        /*
         * YouTube: enlaces normales, Shorts, directos y embeds.
         */
        if (
            in_array(
                $host,
                [
                    'youtube.com',
                    'www.youtube.com',
                    'm.youtube.com',
                ],
                true
            )
        ) {
            if (
                $path === '/watch'
                && isset($query['v'])
                && is_string($query['v'])
                && preg_match(
                    '~^[A-Za-z0-9_-]{11}$~',
                    $query['v']
                )
            ) {
                return 'https://www.youtube.com/embed/'
                    . $query['v'];
            }

            if (
                preg_match(
                    '~^/(?:embed|shorts|live)/([A-Za-z0-9_-]{11})/?$~',
                    $path,
                    $matches
                )
            ) {
                return 'https://www.youtube.com/embed/'
                    . $matches[1];
            }

            return null;
        }

        /*
         * Vimeo: enlaces estándar a videos públicos.
         * https://vimeo.com/123456789
         *
         * Los enlaces privados con hash no se admiten.
         */
        if (
            in_array(
                $host,
                ['vimeo.com', 'www.vimeo.com'],
                true
            )
        ) {
            if (
                !isset($query['h'])
                && preg_match(
                    '~^/([0-9]+)/?$~',
                    $path,
                    $matches
                )
            ) {
                return 'https://player.vimeo.com/video/'
                    . $matches[1];
            }

            return null;
        }

        /*
         * TikTok: enlace completo del video.
         * https://www.tiktok.com/@usuario/video/1234567890123456789
         *
         * También acepta la dirección del reproductor oficial.
         */
        if (
            in_array(
                $host,
                ['tiktok.com', 'www.tiktok.com'],
                true
            )
        ) {
            if (
                preg_match(
                    '~^/@[A-Za-z0-9._]+/video/([0-9]+)/?$~',
                    $path,
                    $matches
                )
                || preg_match(
                    '~^/player/v1/([0-9]+)/?$~',
                    $path,
                    $matches
                )
            ) {
                return 'https://www.tiktok.com/player/v1/'
                    . $matches[1]
                    . '?autoplay=0&controls=1&description=1';
            }

            return null;
        }

        return null;
    }

    protected static function booted(): void
    {
        static::deleted(function (OrganizationEvent $event) {
            $imagePath = $event->image_path;

            DB::afterCommit(function () use ($imagePath) {
                self::deleteImageFile($imagePath);
            });
        });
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
                        'No se pudo eliminar la imagen del evento: '
                        . $path
                    )
                );
            }
        } catch (\Throwable $exception) {
            report($exception);
        }
    }
}