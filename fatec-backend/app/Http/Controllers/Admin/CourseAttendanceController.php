<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\CourseRegistration;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class CourseAttendanceController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => Course::query()
                ->orderBy('title')
                ->get(['id', 'title']),
        ]);
    }

    public function show(Course $course): JsonResponse
    {
        $report = DB::transaction(function () use ($course) {
            $currentCourse = Course::query()
                ->lockForUpdate()
                ->findOrFail($course->id);

            // No se pagina: el reporte incluye a todos los inscritos.
            $participants = CourseRegistration::query()
                ->where('course_id', $currentCourse->id)
                ->orderBy('name')
                ->orderBy('id')
                ->get(['id', 'name', 'church']);

            return [
                'course' => [
                    'id' => $currentCourse->id,
                    'title' => $currentCourse->title,
                    'modality' => $currentCourse->modality,
                    'schedule' => $currentCourse->schedule,
                    'start_date' => $currentCourse->start_date->toDateString(),
                    'end_date' => $currentCourse->end_date->toDateString(),
                ],
                'participants' => $participants,
                'total' => $participants->count(),
            ];
        });

        return response()->json([
            'data' => $report,
        ]);
    }
}