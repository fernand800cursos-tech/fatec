<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ArticleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
            'status' => [
                'nullable',
                Rule::in([
                    'borrador',
                    'pendiente',
                    'publicado',
                    'archivado',
                    'todos',
                ]),
            ],
        ]);

        $status = $data['status'] ?? 'pendiente';

        $query = Article::query()
            ->with([
                'category:id,name',
                'author:id,name',
            ])
            ->orderByDesc('updated_at')
            ->orderByDesc('id');

        if ($status !== 'todos') {
            $query->where('status', $status);
        }

        $articles = $query->paginate(10);

        return response()->json([
            'data' => $articles->items(),
            'meta' => [
                'current_page' => $articles->currentPage(),
                'last_page' => $articles->lastPage(),
                'total' => $articles->total(),
            ],
        ]);
    }

    public function pdf(int $article): BinaryFileResponse
    {
        $currentArticle = Article::query()->findOrFail($article);

        abort_unless(
            Storage::disk('local')->exists($currentArticle->pdf_path),
            404,
            'No se encontró el archivo PDF.'
        );

        return response()->file(
            Storage::disk('local')->path($currentArticle->pdf_path),
            [
                'Content-Type' => 'application/pdf',
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ]
        );
    }

    public function publish(int $article): JsonResponse
    {
        $publishedArticle = DB::transaction(function () use ($article) {
            $currentArticle = Article::query()
                ->lockForUpdate()
                ->findOrFail($article);

            abort_unless(
                $currentArticle->status === 'pendiente',
                409,
                'Solo puedes publicar artículos pendientes de revisión.'
            );

            abort_unless(
                Storage::disk('local')->exists($currentArticle->pdf_path),
                422,
                'No se encontró el PDF. Devuelve el artículo para que el escritor lo cargue nuevamente.'
            );

            $currentArticle->status = 'publicado';
            $currentArticle->review_notes = null;
            $currentArticle->save();

            return $currentArticle;
        });

        return response()->json([
            'message' => 'El artículo se marcó como publicado correctamente.',
            'data' => $publishedArticle->load([
                'category:id,name',
                'author:id,name',
            ]),
        ]);
    }

    public function returnToDraft(
        Request $request,
        int $article
    ): JsonResponse {
        if (is_string($request->input('review_notes'))) {
            $request->merge([
                'review_notes' => trim($request->input('review_notes')),
            ]);
        }

        $data = $request->validate([
            'review_notes' => ['required', 'string', 'max:1500'],
        ], [
            'review_notes.required' => 'Escribe qué debe corregir el escritor.',
            'review_notes.max' => 'La observación no puede superar los 1500 caracteres.',
        ]);

        $returnedArticle = DB::transaction(function () use ($article, $data) {
            $currentArticle = Article::query()
                ->lockForUpdate()
                ->findOrFail($article);

            abort_unless(
                $currentArticle->status === 'pendiente',
                409,
                'Solo puedes devolver artículos pendientes de revisión.'
            );

            $currentArticle->status = 'borrador';
            $currentArticle->review_notes = $data['review_notes'];
            $currentArticle->save();

            return $currentArticle;
        });

        return response()->json([
            'message' => 'El artículo se devolvió a borrador con la observación.',
            'data' => $returnedArticle->load([
                'category:id,name',
                'author:id,name',
            ]),
        ]);
    }

    public function destroy(
        Request $request,
        int $article
    ): JsonResponse {
        $request->validate([
            'confirm_delete' => ['required', 'accepted'],
        ], [
            'confirm_delete.required' => 'Confirma la eliminación del artículo y su PDF.',
            'confirm_delete.accepted' => 'Debes confirmar la eliminación.',
        ]);

        $pdfPath = DB::transaction(function () use ($article) {
            $currentArticle = Article::query()
                ->lockForUpdate()
                ->findOrFail($article);

            $path = $currentArticle->pdf_path;

            $currentArticle->delete();

            return $path;
        });

        // El archivo se elimina después de confirmar
        // la eliminación del registro en la base de datos.
        $pdfDeleted = true;

        try {
            if (Storage::disk('local')->exists($pdfPath)) {
                $pdfDeleted = Storage::disk('local')->delete($pdfPath);
            }

            if (!$pdfDeleted) {
                report(new \RuntimeException(
                    'No se pudo eliminar el PDF de un artículo eliminado.'
                ));
            }
        } catch (\Throwable $exception) {
            $pdfDeleted = false;
            report($exception);
        }

        return response()->json([
            'message' => $pdfDeleted
                ? 'El artículo y su PDF se eliminaron correctamente.'
                : 'El artículo se eliminó, pero no se pudo eliminar el archivo PDF del almacenamiento. Revisa los registros del servidor.',
            'pdf_deleted' => $pdfDeleted,
        ]);
    }
}