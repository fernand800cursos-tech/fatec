<?php

namespace App\Http\Controllers;

use App\Models\OrganizationEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicEventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $events = OrganizationEvent::query()
            ->where('is_published', true)
            ->orderByDesc('start_date')
            ->orderByDesc('id')
            ->paginate(9);

        return response()->json([
            'data' => $events->items(),
            'meta' => [
                'current_page' => $events->currentPage(),
                'last_page' => $events->lastPage(),
                'total' => $events->total(),
            ],
        ]);
    }

    public function show(OrganizationEvent $event): JsonResponse
    {
        abort_unless(
            $event->is_published,
            404,
            'Este evento no está disponible.'
        );

        return response()->json([
            'data' => $event,
        ]);
    }
}