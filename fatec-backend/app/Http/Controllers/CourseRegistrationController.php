<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\CourseRegistration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Illuminate\Validation\ValidationException;

class CourseRegistrationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
            'course_id' => [
                'nullable',
                'integer',
                'exists:courses,id',
            ],
        ]);

        $query = CourseRegistration::query()
            ->with('course:id,title')
            ->orderByDesc('id');

        if (!empty($data['course_id'])) {
            $query->where('course_id', $data['course_id']);
        }

        $registrations = $query->paginate(15);

        return response()->json([
            'data' => $registrations->items(),
            'meta' => [
                'current_page' => $registrations->currentPage(),
                'last_page' => $registrations->lastPage(),
                'total' => $registrations->total(),
            ],
        ]);
    }

    public function store(
        Request $request,
        int $course
    ): JsonResponse {
        $data = $this->validateParticipant($request);

        $receiptPath = null;

        try {
            $result = DB::transaction(function () use ($course, $data, $request, &$receiptPath) {
                $currentCourse = Course::query()
                    ->lockForUpdate()
                    ->findOrFail($course);

                abort_unless(
                    $currentCourse->is_published,
                    404,
                    'Este curso no está disponible.'
                );

                abort_unless(
                    $currentCourse->registration_enabled,
                    409,
                    'Las inscripciones están deshabilitadas para este curso.'
                );

                abort_unless(
                    $currentCourse->registration_start_date !== null
                        && $currentCourse->registration_end_date !== null,
                    409,
                    'El curso todavía no tiene un período de inscripción configurado.'
                );

                $today = now('America/Guayaquil')->toDateString();

                $start = $currentCourse->registration_start_date
                    ->toDateString();

                $end = $currentCourse->registration_end_date
                    ->toDateString();

                abort_if(
                    $today < $start,
                    409,
                    'El período de inscripción todavía no ha comenzado.'
                );

                abort_if(
                    $today > $end,
                    409,
                    'El período de inscripción ha finalizado.'
                );

                abort_if(
                    $today > $currentCourse->end_date->toDateString(),
                    409,
                    'Este curso ya ha finalizado.'
                );

                $alreadyRegistered = CourseRegistration::query()
                    ->where('course_id', $currentCourse->id)
                    ->where('email', $data['email'])
                    ->exists();

                abort_if(
                    $alreadyRegistered,
                    409,
                    'Este correo ya tiene una inscripción en el curso.'
                );

                $registeredCount = CourseRegistration::query()
                    ->where('course_id', $currentCourse->id)
                    ->count();

                abort_if(
                    $currentCourse->capacity !== null
                        && $registeredCount >= $currentCourse->capacity,
                    409,
                    'Este curso ya no tiene cupos disponibles.'
                );

                // Se valida contra el curso bloqueado, nunca contra valores del navegador.
                $paid = !$currentCourse->is_free;

                $request->validate([
                    'receipt' => [
                        Rule::requiredIf($paid),
                        Rule::prohibitedIf(!$paid),
                        'file',
                        'mimes:jpg,jpeg,png,pdf',
                        'extensions:jpg,jpeg,png,pdf',
                        'max:5120',
                    ],
                ], [
                    'receipt.required' => 'Adjunta el comprobante de pago para confirmar la inscripción.',
                    'receipt.prohibited' => 'Este curso es gratuito y no requiere comprobante.',
                    'receipt.file' => 'Selecciona un archivo válido.',
                    'receipt.mimes' => 'El comprobante debe ser JPG, PNG o PDF.',
                    'receipt.extensions' => 'El comprobante debe tener extensión JPG, PNG o PDF.',
                    'receipt.max' => 'El comprobante no puede superar los 5 MB.',
                ]);

                if ($paid) {
                    $receiptPath = $request->file('receipt')->store(
                        'course-receipts', 'local'
                    );
                    if (!$receiptPath) {
                        throw new \RuntimeException('No se pudo guardar el comprobante.');
                    }
                }

                $registration = new CourseRegistration([
                    'course_id' => $currentCourse->id,
                    'name' => $data['name'],
                    'email' => $data['email'],
                    'phone' => $data['phone'],
                    'church' => $data['church'],
                    'investment_amount' => $paid ? $currentCourse->investment_amount : 0,
                    'payment_status' => $paid ? 'pendiente' : 'no_aplica',
                ]);

                $registration->receipt_path = $receiptPath;
                $registration->receipt_mime = $paid
                    ? $request->file('receipt')->getMimeType()
                    : null;
                $registration->save();

                return [
                    'payment_status' => $registration->payment_status,
                    'whatsapp_group_url' => $currentCourse->whatsapp_group_url,
                ];
            });
        } catch (\Throwable $exception) {
            // También limpia el archivo cuando la transacción se revierte.
            CourseRegistration::deleteReceiptFile($receiptPath);
            throw $exception;
        }

        return response()->json([
            'message' => $result['payment_status'] === 'pendiente'
                ? 'Tu inscripción se registró. El comprobante está pendiente de revisión.'
                : 'Tu inscripción se registró correctamente.',
            'data' => $result,
        ], 201)->header('Cache-Control', 'private, no-store');
    }

    public function update(
        Request $request,
        CourseRegistration $registration
    ): JsonResponse {
        $data = $this->validateParticipant($request);

        $updatedRegistration = DB::transaction(function () use (
            $registration,
            $data
        ) {
            Course::query()
                ->lockForUpdate()
                ->findOrFail($registration->course_id);

            $currentRegistration = CourseRegistration::query()
                ->lockForUpdate()
                ->findOrFail($registration->id);

            $duplicate = CourseRegistration::query()
                ->where('course_id', $currentRegistration->course_id)
                ->where('email', $data['email'])
                ->where('id', '!=', $currentRegistration->id)
                ->exists();

            if ($duplicate) {
                throw ValidationException::withMessages([
                    'email' => [
                        'Este correo ya está inscrito en el mismo curso.',
                    ],
                ]);
            }

            // Solo modifica los datos de contacto.
            // La inscripción conserva su curso.
            $currentRegistration->update([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'church' => $data['church'],
            ]);

            return $currentRegistration;
        });

        return response()->json([
            'message' => 'La inscripción se actualizó correctamente.',
            'data' => $updatedRegistration->load('course:id,title'),
        ]);
    }

    public function destroy(
        CourseRegistration $registration
    ): JsonResponse {
        DB::transaction(function () use ($registration) {
            Course::query()
                ->lockForUpdate()
                ->findOrFail($registration->course_id);

            $currentRegistration = CourseRegistration::query()
                ->lockForUpdate()
                ->findOrFail($registration->id);

            $currentRegistration->delete();
        });

        return response()->json([
            'message' => 'La inscripción se eliminó y el cupo se liberó.',
        ]);
    }

    public function receipt(CourseRegistration $registration): BinaryFileResponse
    {
        abort_unless($registration->receipt_path, 404, 'Esta inscripción no tiene comprobante.');
        $disk = Storage::disk('local');
        abort_unless($disk->exists($registration->receipt_path), 404, 'No se encontró el comprobante.');

        $mime = $registration->receipt_mime;
        abort_unless(in_array($mime, ['application/pdf', 'image/jpeg', 'image/png'], true), 422);
        $extension = match ($mime) {
            'application/pdf' => 'pdf',
            'image/png' => 'png',
            default => 'jpg',
        };

        return response()->file($disk->path($registration->receipt_path), [
            'Content-Type' => $mime,
            'Content-Disposition' => 'inline; filename="comprobante-' . $registration->id . '.' . $extension . '"',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function reviewPayment(Request $request, CourseRegistration $registration): JsonResponse
    {
        $data = $request->validate([
            'payment_status' => ['required', Rule::in(['pendiente', 'aprobado', 'rechazado'])],
        ]);

        $updated = DB::transaction(function () use ($registration, $data) {
            Course::query()->lockForUpdate()->findOrFail($registration->course_id);
            $current = CourseRegistration::query()->lockForUpdate()->findOrFail($registration->id);

            abort_unless((float) $current->investment_amount > 0 && $current->receipt_path, 409,
                'Esta inscripción no tiene un pago con comprobante para revisar.');

            $current->payment_status = $data['payment_status'];
            $current->save();
            return $current;
        });

        return response()->json([
            'message' => 'Estado del pago actualizado. La inscripción conserva su cupo.',
            'data' => $updated->load('course:id,title'),
        ]);
    }

    private function validateParticipant(Request $request): array
    {
        foreach (['name', 'email', 'phone', 'church'] as $field) {
            if (is_string($request->input($field))) {
                $value = trim($request->input($field));

                $request->merge([
                    $field => $field === 'email'
                        ? strtolower($value)
                        : $value,
                ]);
            }
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:254'],
            'phone' => ['nullable', 'string', 'max:30'],
            'church' => ['required', 'string', 'max:180'],
        ], [
            'church.required' => 'Escribe la iglesia a la que perteneces o indica que no perteneces a una.',
            'church.max' => 'La iglesia no puede superar los 180 caracteres.',
            'name.required' => 'Escribe el nombre completo.',
            'name.max' => 'El nombre no puede superar los 150 caracteres.',
            'email.required' => 'Escribe el correo electrónico.',
            'email.email' => 'Escribe un correo electrónico válido.',
            'email.max' => 'El correo no puede superar los 254 caracteres.',
            'phone.max' => 'El teléfono no puede superar los 30 caracteres.',
        ]);

        return [
            'church' => $data['church'],
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => ($data['phone'] ?? '') !== ''
                ? $data['phone']
                : null,
        ];
    }
}