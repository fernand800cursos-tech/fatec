<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CourseImageController extends Controller
{
    public function store(
        Request $request,
        Course $course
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
            ->storePublicly('courses', 'public');

        if (!$newPath) {
            abort(500, 'No se pudo guardar la imagen.');
        }

        $oldPath = null;

        try {
            $updatedCourse = DB::transaction(function () use (
                $course,
                $newPath,
                &$oldPath
            ) {
                $currentCourse = Course::query()
                    ->lockForUpdate()
                    ->findOrFail($course->id);

                $oldPath = $currentCourse->image_path;

                $currentCourse->image_path = $newPath;
                $currentCourse->save();

                return $currentCourse;
            });
        } catch (\Throwable $exception) {
            Course::deleteImageFile($newPath);

            throw $exception;
        }

        if ($oldPath !== $newPath) {
            Course::deleteImageFile($oldPath);
        }

        return response()->json([
            'message' => 'La imagen del curso se guardó correctamente.',
            'data' => $updatedCourse,
        ]);
    }

    public function destroy(Course $course): JsonResponse
    {
        $oldPath = null;

        $updatedCourse = DB::transaction(function () use (
            $course,
            &$oldPath
        ) {
            $currentCourse = Course::query()
                ->lockForUpdate()
                ->findOrFail($course->id);

            $oldPath = $currentCourse->image_path;

            $currentCourse->image_path = null;
            $currentCourse->save();

            return $currentCourse;
        });

        Course::deleteImageFile($oldPath);

        return response()->json([
            'message' => 'La imagen del curso se quitó correctamente.',
            'data' => $updatedCourse,
        ]);
    }
}