<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryAlbum;
use App\Models\GalleryPhoto;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GalleryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $albums = GalleryAlbum::query()
            ->withCount('photos')
            ->orderByDesc('id')
            ->paginate(10);

        return response()->json([
            'data' => $albums->items(),
            'meta' => [
                'current_page' => $albums->currentPage(),
                'last_page' => $albums->lastPage(),
                'total' => $albums->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $album = GalleryAlbum::create(
            $this->validateAlbum($request)
        );

        return response()->json([
            'message' => 'Álbum creado correctamente.',
            'data' => $album->loadCount('photos'),
        ], 201);
    }

    public function show(GalleryAlbum $album): JsonResponse
    {
        return response()->json([
            'data' => $album
                ->load('photos')
                ->loadCount('photos'),
        ]);
    }

    public function update(
        Request $request,
        GalleryAlbum $album
    ): JsonResponse {
        $data = $this->validateAlbum($request);

        $updatedAlbum = DB::transaction(function () use (
            $album,
            $data
        ) {
            $currentAlbum = GalleryAlbum::query()
                ->lockForUpdate()
                ->findOrFail($album->id);

            $currentAlbum->update($data);

            return $currentAlbum;
        });

        return response()->json([
            'message' => 'Álbum actualizado correctamente.',
            'data' => $updatedAlbum->loadCount('photos'),
        ]);
    }

    public function destroy(
        Request $request,
        GalleryAlbum $album
    ): JsonResponse {
        $request->validate([
            'confirm_delete' => ['required', 'accepted'],
        ], [
            'confirm_delete.required' =>
                'Confirma la eliminación del álbum.',
            'confirm_delete.accepted' =>
                'Debes confirmar la eliminación del álbum.',
        ]);

        DB::transaction(function () use ($album) {
            $currentAlbum = GalleryAlbum::query()
                ->lockForUpdate()
                ->findOrFail($album->id);

            $paths = $currentAlbum->photos()
                ->pluck('path')
                ->all();

            // La base de datos elimina los registros de fotografías
            // mediante la relación con cascadeOnDelete.
            $currentAlbum->delete();

            // Los archivos se eliminan después de confirmar
            // que la operación en la base de datos fue exitosa.
            DB::afterCommit(function () use ($paths) {
                foreach ($paths as $path) {
                    GalleryPhoto::deleteImageFile($path);
                }
            });
        });

        return response()->json([
            'message' =>
                'El álbum y sus fotografías se eliminaron correctamente.',
        ]);
    }

    public function uploadPhotos(
        Request $request,
        GalleryAlbum $album
    ): JsonResponse {
        $request->validate([
            'photos' => [
                'required',
                'array',
                'min:1',
                'max:10',
            ],
            'photos.*' => [
                'required',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'extensions:jpg,jpeg,png,webp',
                'max:2048',
            ],
        ], [
            'photos.required' =>
                'Selecciona al menos una fotografía.',
            'photos.array' =>
                'La selección de fotografías no es válida.',
            'photos.max' =>
                'Puedes subir hasta 10 fotografías por carga.',
            'photos.*.image' =>
                'Todos los archivos deben ser imágenes.',
            'photos.*.mimes' =>
                'Solo se permiten imágenes JPG, PNG o WebP.',
            'photos.*.extensions' =>
                'Solo se permiten archivos JPG, PNG o WebP.',
            'photos.*.max' =>
                'Cada fotografía puede pesar como máximo 2 MB.',
        ]);

        $storedPaths = [];

        try {
            $photos = DB::transaction(function () use (
                $request,
                $album,
                &$storedPaths
            ) {
                $currentAlbum = GalleryAlbum::query()
                    ->lockForUpdate()
                    ->findOrFail($album->id);

                $files = $request->file('photos');

                $currentCount = $currentAlbum->photos()->count();

                abort_if(
                    $currentCount + count($files) > 100,
                    409,
                    'Un álbum puede contener hasta 100 fotografías.'
                );

                $createdPhotos = [];

                foreach ($files as $file) {
                    $path = $file->storePublicly(
                        'gallery',
                        'public'
                    );

                    if (!$path) {
                        throw new \RuntimeException(
                            'No se pudo guardar una fotografía.'
                        );
                    }

                    $storedPaths[] = $path;

                    $photo = new GalleryPhoto();
                    $photo->gallery_album_id = $currentAlbum->id;
                    $photo->path = $path;
                    $photo->save();

                    $createdPhotos[] = $photo;
                }

                return $createdPhotos;
            });
        } catch (\Throwable $exception) {
            // Evita dejar archivos sin registro si falla la carga.
            foreach ($storedPaths as $path) {
                GalleryPhoto::deleteImageFile($path);
            }

            throw $exception;
        }

        return response()->json([
            'message' => 'Fotografías guardadas correctamente.',
            'data' => $photos,
        ], 201);
    }

    public function updatePhoto(
        Request $request,
        GalleryAlbum $album,
        GalleryPhoto $photo
    ): JsonResponse {
        if (is_string($request->input('caption'))) {
            $request->merge([
                'caption' => trim($request->input('caption')),
            ]);
        }

        $data = $request->validate([
            'caption' => ['nullable', 'string', 'max:255'],
        ], [
            'caption.max' =>
                'La descripción no puede superar los 255 caracteres.',
        ]);

        $updatedPhoto = DB::transaction(function () use (
            $album,
            $photo,
            $data
        ) {
            GalleryAlbum::query()
                ->lockForUpdate()
                ->findOrFail($album->id);

            $currentPhoto = GalleryPhoto::query()
                ->where('gallery_album_id', $album->id)
                ->lockForUpdate()
                ->findOrFail($photo->id);

            $currentPhoto->update([
                'caption' => $data['caption'] ?? null,
            ]);

            return $currentPhoto;
        });

        return response()->json([
            'message' => 'Descripción actualizada correctamente.',
            'data' => $updatedPhoto,
        ]);
    }

    public function deletePhoto(
        GalleryAlbum $album,
        GalleryPhoto $photo
    ): JsonResponse {
        DB::transaction(function () use ($album, $photo) {
            GalleryAlbum::query()
                ->lockForUpdate()
                ->findOrFail($album->id);

            $currentPhoto = GalleryPhoto::query()
                ->where('gallery_album_id', $album->id)
                ->lockForUpdate()
                ->findOrFail($photo->id);

            $path = $currentPhoto->path;

            $currentPhoto->delete();

            DB::afterCommit(function () use ($path) {
                GalleryPhoto::deleteImageFile($path);
            });
        });

        return response()->json([
            'message' => 'Fotografía eliminada correctamente.',
        ]);
    }

    private function validateAlbum(Request $request): array
    {
        foreach (['title', 'description'] as $field) {
            if (is_string($request->input($field))) {
                $request->merge([
                    $field => trim($request->input($field)),
                ]);
            }
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:3000'],
            'is_published' => ['required', 'boolean'],
        ], [
            'title.required' => 'Escribe el título del álbum.',
            'title.max' =>
                'El título no puede superar los 180 caracteres.',
            'description.max' =>
                'La descripción no puede superar los 3000 caracteres.',
            'is_published.required' =>
                'Indica si el álbum estará publicado.',
            'is_published.boolean' =>
                'El estado de publicación no es válido.',
        ]);

        return array_merge([
            'description' => null,
        ], $data);
    }
}