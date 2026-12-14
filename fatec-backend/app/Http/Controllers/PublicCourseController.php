<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\CourseRegistration;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicCourseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $courses = $this->publishedCourses()
            ->orderByDesc('start_date')
            ->orderByDesc('id')
            ->paginate(9);

        return response()->json([
            'data' => $courses->getCollection()
                ->map(fn (Course $course) => $this->publicData($course))
                ->values(),
            'meta' => [
                'current_page' => $courses->currentPage(),
                'last_page' => $courses->lastPage(),
                'total' => $courses->total(),
            ],
        ]);
    }

    public function show(Course $course): JsonResponse
    {
        $currentCourse = $this->publishedCourses()
            ->findOrFail($course->id);

        return response()->json([
            'data' => $this->publicData($currentCourse),
        ]);
    }

    private function publishedCourses(): Builder
    {
        return Course::query()
            ->select('courses.*')
            ->addSelect([
                'registrations_count' => CourseRegistration::query()
                    ->selectRaw('COUNT(*)')
                    ->whereColumn(
                        'course_registrations.course_id',
                        'courses.id'
                    ),
            ])
            ->where('is_published', true);
    }

    private function publicData(Course $course): array
    {
        $registered = (int) $course->registrations_count;

        $remaining = $course->capacity === null
            ? null
            : max(0, $course->capacity - $registered);

        $today = now('America/Guayaquil')->toDateString();
        $start = $course->registration_start_date?->toDateString();
        $end = $course->registration_end_date?->toDateString();

        $canRegister = false;

        if (!$course->registration_enabled) {
            $message = 'Inscripciones deshabilitadas.';
        } elseif (!$start || !$end) {
            $message = 'El período de inscripción todavía no está disponible.';
        } elseif ($today < $start) {
            $message = 'Las inscripciones todavía no han comenzado.';
        } elseif (
            $today > $end
            || $today > $course->end_date->toDateString()
        ) {
            $message = 'El período de inscripción ha finalizado.';
        } elseif ($remaining !== null && $remaining === 0) {
            $message = 'No quedan cupos disponibles.';
        } else {
            $canRegister = true;
            $message = 'Inscripciones abiertas.';
        }

        return [
            'id' => $course->id,
            'title' => $course->title,
            'description' => $course->description,
            'modality' => $course->modality,
            'image_url' => $course->image_url,
            'start_date' => $course->start_date->toDateString(),
            'end_date' => $course->end_date->toDateString(),
            'schedule' => $course->schedule,
            'capacity' => $course->capacity,

            'is_free' => $course->is_free,
            'investment_amount' => $course->investment_amount,

            'bank_name' => $course->is_free
                ? null
                : $course->bank_name,

            'bank_account_type' => $course->is_free
                ? null
                : $course->bank_account_type,

            'bank_account_number' => $course->is_free
                ? null
                : $course->bank_account_number,

            'bank_account_holder' => $course->is_free
                ? null
                : $course->bank_account_holder,

            'payment_instructions' => $course->is_free
                ? null
                : $course->payment_instructions,

            'whatsapp_group_url' => $canRegister
                ? $course->whatsapp_group_url
                : null,

            'registration_start_date' => $start,
            'registration_end_date' => $end,
            'remaining_capacity' => $remaining,
            'can_register' => $canRegister,
            'registration_message' => $message,
        ];
    }
}