<?php

namespace App\Http\Controllers\Writer;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->profileData($request->user()),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'biography' => [
                'nullable',
                'string',
                'max:2000',
            ],
            'photo' => [
                'nullable',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
                'dimensions:max_width=4000,max_height=4000',
            ],
        ], [
            'biography.max' => 'La biografía admite hasta 2000 caracteres.',
            'photo.image' => 'El archivo debe ser una imagen.',
            'photo.mimes' => 'Utiliza una fotografía JPG, PNG o WebP.',
            'photo.max' => 'La fotografía no puede superar los 2 MB.',
            'photo.dimensions' => 'La fotografía no puede superar los 4000 píxeles de ancho o alto.',
            'photo.uploaded' => 'No se pudo subir la fotografía. Comprueba su tamaño.',
        ]);

        $newPath = null;

        if ($request->hasFile('photo')) {
            $newPath = $request->file('photo')
                ->store('writers', 'public');

            if (! $newPath) {
                return response()->json([
                    'message' => 'No se pudo guardar la fotografía.',
                ], 500);
            }
        }

        try {
            [$user, $oldPath] = DB::transaction(
                function () use ($request, $data, $newPath) {
                    $user = User::query()
                        ->lockForUpdate()
                        ->findOrFail($request->user()->id);

                    $oldPath = $user->photo_path;

                    $user->biography = isset($data['biography'])
                        ? trim($data['biography'])
                        : null;

                    if ($newPath) {
                        $user->photo_path = $newPath;
                    }

                    $user->save();

                    return [$user, $oldPath];
                }
            );
        } catch (\Throwable $exception) {
            if ($newPath) {
                Storage::disk('public')->delete($newPath);
            }

            throw $exception;
        }

        // Borra la fotografía anterior después de guardar
        // correctamente la nueva ruta.
        if ($newPath && $oldPath) {
            try {
                Storage::disk('public')->delete($oldPath);
            } catch (\Throwable $exception) {
                report($exception);
            }
        }

        return response()->json([
            'message' => 'Perfil actualizado correctamente.',
            'data' => $this->profileData($user),
        ]);
    }

    private function profileData(User $user): array
    {
        return [
            'name' => $user->name,
            'email' => $user->email,
            'biography' => $user->biography,
            'photo_url' => $user->photo_path
                ? Storage::disk('public')->url($user->photo_path)
                : null,
        ];
    }
}