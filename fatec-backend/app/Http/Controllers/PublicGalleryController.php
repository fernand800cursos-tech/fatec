<?php

namespace App\Http\Controllers;

use App\Models\GalleryAlbum;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicGalleryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $albums = GalleryAlbum::query()
            ->where('is_published', true)
            ->whereHas('photos')
            ->withCount('photos')
            ->orderByDesc('id')
            ->paginate(9);

        // Obtener las portadas de esta página en una sola consulta.
        $albums->getCollection()->load([
            'photos' => fn ($query) => $query->limit(1),
        ]);

        return response()->json([
            'data' => $albums->getCollection()
                ->map(function (GalleryAlbum $album) {
                    return [
                        'id' => $album->id,
                        'title' => $album->title,
                        'description' => $album->description,
                        'photos_count' => $album->photos_count,
                        'cover_url' => $album->photos
                            ->first()?->image_url,
                    ];
                })
                ->values(),
            'meta' => [
                'current_page' => $albums->currentPage(),
                'last_page' => $albums->lastPage(),
                'total' => $albums->total(),
            ],
        ]);
    }

    public function show(GalleryAlbum $album): JsonResponse
    {
        abort_unless(
            $album->is_published,
            404,
            'Este álbum no está disponible.'
        );

        $album->load('photos');

        return response()->json([
            'data' => [
                'id' => $album->id,
                'title' => $album->title,
                'description' => $album->description,
                'photos' => $album->photos->map(function ($photo) {
                    return [
                        'id' => $photo->id,
                        'caption' => $photo->caption,
                        'image_url' => $photo->image_url,
                    ];
                })->values(),
            ],
        ]);
    }
}   