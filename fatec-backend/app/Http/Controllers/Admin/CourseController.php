<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\CourseRegistration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CourseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $courses = Course::query()
            ->select('courses.*')
            ->addSelect([
                'registrations_count' => CourseRegistration::query()
                    ->selectRaw('COUNT(*)')
                    ->whereColumn(
                        'course_registrations.course_id',
                        'courses.id'
                    ),
            ])
            ->orderByDesc('id')
            ->paginate(10);

        return response()->json([
            'data' => $courses->items(),
            'meta' => [
                'current_page' => $courses->currentPage(),
                'last_page' => $courses->lastPage(),
                'total' => $courses->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $course = Course::create($this->validateCourse($request));

        return response()->json([
            'message' => 'El curso se creó correctamente.',
            'data' => $course,
        ], 201);
    }

    public function show(Course $course): JsonResponse
    {
        $course->setAttribute(
            'registrations_count',
            CourseRegistration::query()
                ->where('course_id', $course->id)
                ->count()
        );

        return response()->json([
            'data' => $course,
        ]);
    }

    public function update(
        Request $request,
        Course $course
    ): JsonResponse {
        $data = $this->validateCourse($request);

        $updatedCourse = DB::transaction(function () use ($course, $data) {
            $currentCourse = Course::query()
                ->lockForUpdate()
                ->findOrFail($course->id);

            $registeredCount = CourseRegistration::query()
                ->where('course_id', $currentCourse->id)
                ->count();

            abort_if(
                $data['capacity'] !== null
                    && $data['capacity'] < $registeredCount,
                409,
                'Los cupos no pueden ser menores que la cantidad de participantes inscritos.'
            );

            $currentCourse->update($data);

            return $currentCourse;
        });

        return response()->json([
            'message' => 'El curso se actualizó correctamente.',
            'data' => $updatedCourse,
        ]);
    }

    public function destroy(
        Request $request,
        Course $course
    ): JsonResponse {
        $request->validate([
            'confirm_delete' => ['required', 'accepted'],
        ], [
            'confirm_delete.required' => 'Confirma la eliminación del curso y sus inscripciones.',
            'confirm_delete.accepted' => 'Debes confirmar la eliminación.',
        ]);

        $deletedRegistrations = DB::transaction(function () use ($course) {
            $currentCourse = Course::query()
                ->lockForUpdate()
                ->findOrFail($course->id);

            // Primero elimina las inscripciones para respetar
            // la relación existente en la base de datos.
            $deleted = 0;
            // delete() por modelo ejecuta la limpieza privada del comprobante.
            CourseRegistration::query()
                ->where('course_id', $currentCourse->id)
                ->chunkById(100, function ($registrations) use (&$deleted) {
                    foreach ($registrations as $registration) {
                        $registration->delete();
                        $deleted++;
                    }
                });

            // El modelo Course se encarga de eliminar su imagen
            // después de confirmar la transacción.
            $currentCourse->delete();

            return $deleted;
        });

        return response()->json([
            'message' => "El curso se eliminó junto con {$deletedRegistrations} inscripciones.",
            'deleted_registrations' => $deletedRegistrations,
        ]);
    }

    private function validateCourse(Request $request): array
    {
        foreach (['title', 'description', 'schedule', 'bank_name', 'bank_account_type', 'bank_account_number', 'bank_account_holder', 'payment_instructions', 'whatsapp_group_url'] as $field) {
            if (is_string($request->input($field))) {
                $request->merge([
                    $field => trim($request->input($field)),
                ]);
            }
        }

        $paid = !$request->boolean('is_free');

        $data = $request->validate([
            'is_free' => ['required', 'boolean'],
            'investment_amount' => [Rule::excludeIf(!$paid), 'required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:999999.99'],
            'bank_name' => [Rule::excludeIf(!$paid), 'required', 'string', 'max:120'],
            'bank_account_type' => [Rule::excludeIf(!$paid), 'required', 'string', 'max:80'],
            'bank_account_number' => [Rule::excludeIf(!$paid), 'required', 'string', 'max:80'],
            'bank_account_holder' => [Rule::excludeIf(!$paid), 'required', 'string', 'max:180'],
            'payment_instructions' => [Rule::excludeIf(!$paid), 'nullable', 'string', 'max:2000'],
            'whatsapp_group_url' => [
                'nullable', 'string', 'max:500',
                function ($attribute, $value, $fail) {
                    if (!preg_match('~^https://chat\\.whatsapp\\.com/[A-Za-z0-9]+/?(?:\\?[^\\s#]*)?$~D', $value)) {
                        $fail('Utiliza el enlace de invitación HTTPS de un grupo: https://chat.whatsapp.com/...');
                    }
                },
            ],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['required', 'string', 'max:5000'],
            'modality' => [
                'required',
                Rule::in(['presencial', 'virtual']),
            ],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:start_date',
            ],
            'schedule' => ['required', 'string', 'max:255'],
            'capacity' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'is_published' => ['required', 'boolean'],
            'registration_enabled' => ['required', 'boolean'],
            'registration_start_date' => [
                'nullable',
                Rule::requiredIf($request->boolean('registration_enabled')),
                'required_with:registration_end_date',
                'date_format:Y-m-d',
            ],
            'registration_end_date' => [
                'nullable',
                Rule::requiredIf($request->boolean('registration_enabled')),
                'required_with:registration_start_date',
                'date_format:Y-m-d',
                'after_or_equal:registration_start_date',
                'before_or_equal:end_date',
            ],
        ], [
            'required' => 'El campo :attribute es obligatorio.',
            'required_with' => 'Completa también el campo :attribute.',
            'string' => 'El campo :attribute debe contener texto.',
            'max' => 'El campo :attribute supera el máximo permitido (:max).',
            'integer' => 'El campo :attribute debe ser un número entero.',
            'min' => 'El campo :attribute debe ser al menos :min.',
            'boolean' => 'El valor de :attribute no es válido.',
            'date_format' => 'El campo :attribute debe tener el formato año-mes-día.',
            'modality.in' => 'Selecciona Presencial o Virtual.',
            'end_date.after_or_equal' => 'La finalización no puede ser anterior al inicio del curso.',
            'registration_end_date.after_or_equal' => 'El cierre de inscripción no puede ser anterior a su apertura.',
            'registration_end_date.before_or_equal' => 'Las inscripciones no pueden cerrar después de finalizar el curso.',
        ], [
            'is_free' => 'tipo de inversión',
            'investment_amount' => 'inversión',
            'bank_name' => 'banco',
            'bank_account_type' => 'tipo de cuenta',
            'bank_account_number' => 'número de cuenta',
            'bank_account_holder' => 'titular de la cuenta',
            'payment_instructions' => 'instrucciones de pago',
            'whatsapp_group_url' => 'grupo de WhatsApp',
            'title' => 'nombre del curso',
            'description' => 'descripción',
            'modality' => 'modalidad',
            'start_date' => 'fecha de inicio',
            'end_date' => 'fecha de finalización',
            'schedule' => 'horario',
            'capacity' => 'cupos',
            'is_published' => 'publicación',
            'registration_enabled' => 'habilitación de inscripciones',
            'registration_start_date' => 'inicio de inscripciones',
            'registration_end_date' => 'cierre de inscripciones',
        ]);

        if ($data['is_free']) {
            $data['investment_amount'] = 0;
            foreach (['bank_name', 'bank_account_type', 'bank_account_number', 'bank_account_holder', 'payment_instructions'] as $field) {
                $data[$field] = null;
            }
        }

        return array_merge([
            'whatsapp_group_url' => null,
            'payment_instructions' => null,
            'capacity' => null,
            'registration_start_date' => null,
            'registration_end_date' => null,
        ], $data);
    }
}