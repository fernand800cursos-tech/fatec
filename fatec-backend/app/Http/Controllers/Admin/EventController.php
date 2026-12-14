<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OrganizationEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $events = OrganizationEvent::query()
            ->orderByDesc('id')
            ->paginate(10);

        return response()->json([
            'data' => $events->items(),
            'meta' => [
                'current_page' => $events->currentPage(),
                'last_page' => $events->lastPage(),
                'total' => $events->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $event = OrganizationEvent::create(
            $this->validateEvent($request)
        );

        return response()->json([
            'message' => 'Evento creado correctamente.',
            'data' => $event,
        ], 201);
    }

    public function show(OrganizationEvent $event): JsonResponse
    {
        return response()->json([
            'data' => $event,
        ]);
    }

    public function update(
        Request $request,
        OrganizationEvent $event
    ): JsonResponse {
        $data = $this->validateEvent($request);

        $updatedEvent = DB::transaction(function () use ($event, $data) {
            $currentEvent = OrganizationEvent::query()
                ->lockForUpdate()
                ->findOrFail($event->id);

            $currentEvent->update($data);

            return $currentEvent;
        });

        return response()->json([
            'message' => 'Evento actualizado correctamente.',
            'data' => $updatedEvent,
        ]);
    }

    public function destroy(
        Request $request,
        OrganizationEvent $event
    ): JsonResponse {
        $request->validate([
            'confirm_delete' => ['required', 'accepted'],
        ], [
            'confirm_delete.required' =>
                'Debes confirmar la eliminación del evento.',
            'confirm_delete.accepted' =>
                'Debes confirmar la eliminación del evento.',
        ]);

        DB::transaction(function () use ($event) {
            $currentEvent = OrganizationEvent::query()
                ->lockForUpdate()
                ->findOrFail($event->id);

            $currentEvent->delete();
        });

        return response()->json([
            'message' => 'Evento eliminado correctamente.',
        ]);
    }

    private function validateEvent(Request $request): array
    {
        foreach ([
            'title',
            'description',
            'schedule',
            'location',
            'video_url',
        ] as $field) {
            if (is_string($request->input($field))) {
                $value = trim($request->input($field));

                $request->merge([
                    $field => $value === '' ? null : $value,
                ]);
            }
        }

        $data = $request->validate([
            'title' => [
                'required',
                'string',
                'max:180',
            ],
            'description' => [
                'required',
                'string',
                'max:5000',
            ],
            'start_date' => [
                'required',
                'date_format:Y-m-d',
            ],
            'schedule' => [
                'required',
                'date_format:H:i',
            ],
            'location' => [
                'required',
                'string',
                'max:255',
            ],
            'is_published' => [
                'required',
                'boolean',
            ],
            'video_url' => [
                'bail',
                'nullable',
                'string',
                'max:2048',
                'url',
                function ($attribute, $value, $fail) {
                    if (
                        OrganizationEvent::videoEmbedUrl($value) === null
                    ) {
                        $fail(
                            'Coloca un enlace HTTPS de YouTube, '
                            . 'un enlace estándar de Vimeo o un enlace '
                            . 'completo de una publicación de TikTok.'
                        );
                    }
                },
            ],
        ], [
            'required' => 'El campo :attribute es obligatorio.',
            'string' => 'El campo :attribute debe ser un texto.',
            'max' => 'El campo :attribute no puede superar :max caracteres.',
            'start_date.date_format' =>
                'Selecciona una fecha válida para el evento.',
            'schedule.date_format' =>
                'Selecciona una hora válida para el evento.',
            'video_url.url' =>
                'Ingresa un enlace válido.',
            'is_published.boolean' =>
                'El estado de publicación no es válido.',
        ], [
            'title' => 'título',
            'description' => 'descripción',
            'start_date' => 'fecha del evento',
            'schedule' => 'hora',
            'location' => 'lugar',
            'video_url' => 'enlace del video',
            'is_published' => 'publicación',
        ]);

        // El evento tiene una sola fecha.
        // Conservamos la compatibilidad con la tabla existente.
        $data['end_date'] = $data['start_date'];

        $data['video_url'] = $data['video_url'] ?? null;

        return $data;
    }
}