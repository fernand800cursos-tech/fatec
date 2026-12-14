<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OrganizationEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EventImageController extends Controller
{
    public function store(
        Request $request,
        OrganizationEvent $event
    ): JsonResponse {
        $request->validate([
            'image' => [
                'required',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
            ],
        ], [
            'image.required' => 'Selecciona una imagen.',
            'image.image' => 'El archivo debe ser una imagen válida.',
            'image.mimes' => 'La imagen debe estar en formato JPG, PNG o WebP.',
            'image.max' => 'La imagen no puede superar los 2 MB.',
            'image.uploaded' => 'No se pudo subir la imagen. Comprueba el límite de carga de PHP.',
        ]);

        $newPath = $request->file('image')
            ->storePublicly('events', 'public');

        if (!$newPath) {
            abort(500, 'No se pudo guardar la imagen.');
        }

        $oldPath = null;

        try {
            $updatedEvent = DB::transaction(function () use (
                $event,
                $newPath,
                &$oldPath
            ) {
                $currentEvent = OrganizationEvent::query()
                    ->lockForUpdate()
                    ->findOrFail($event->id);

                $oldPath = $currentEvent->image_path;

                $currentEvent->image_path = $newPath;
                $currentEvent->save();

                return $currentEvent;
            });
        } catch (\Throwable $exception) {
            OrganizationEvent::deleteImageFile($newPath);

            throw $exception;
        }

        if ($oldPath !== $newPath) {
            OrganizationEvent::deleteImageFile($oldPath);
        }

        return response()->json([
            'message' => 'La imagen del evento se guardó correctamente.',
            'data' => $updatedEvent,
        ]);
    }

    public function destroy(OrganizationEvent $event): JsonResponse
    {
        $oldPath = null;

        $updatedEvent = DB::transaction(function () use (
            $event,
            &$oldPath
        ) {
            $currentEvent = OrganizationEvent::query()
                ->lockForUpdate()
                ->findOrFail($event->id);

            $oldPath = $currentEvent->image_path;

            $currentEvent->image_path = null;
            $currentEvent->save();

            return $currentEvent;
        });

        OrganizationEvent::deleteImageFile($oldPath);

        return response()->json([
            'message' => 'La imagen del evento se quitó correctamente.',
            'data' => $updatedEvent,
        ]);
    }
}