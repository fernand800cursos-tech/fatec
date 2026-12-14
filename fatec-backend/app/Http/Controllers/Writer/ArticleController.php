<?php

namespace App\Http\Controllers\Writer;

use App\Http\Controllers\Controller;
use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ArticleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $articles = Article::query()
            ->where('user_id', $request->user()->id)
            ->with('category:id,name')
            ->orderByDesc('id')
            ->paginate(10);

        return response()->json([
            'data' => $articles->items(),
            'meta' => [
                'current_page' => $articles->currentPage(),
                'last_page' => $articles->lastPage(),
                'total' => $articles->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validateArticle($request, true);

        $path = $request->file('pdf')->store('articles', 'local');

        if (!$path) {
            abort(500, 'No se pudo guardar el archivo PDF.');
        }

        try {
            $article = new Article();

            $article->title = $data['title'];
            $article->summary = $data['summary'];
            $article->category_id = $data['category_id'];
            $article->user_id = $request->user()->id;
            $article->pdf_path = $path;
            $article->status = 'borrador';

            $article->save();
        } catch (\Throwable $exception) {
            $this->deletePdf($path);

            throw $exception;
        }

        return response()->json([
            'message' => 'El borrador se guardó correctamente.',
            'data' => $article->load('category:id,name'),
        ], 201);
    }

    public function update(
        Request $request,
        int $article
    ): JsonResponse {
        $ownedArticle = Article::query()
            ->where('user_id', $request->user()->id)
            ->findOrFail($article);

        abort_unless(
            $ownedArticle->status === 'borrador',
            409,
            'Solo puedes editar artículos que estén en borrador.'
        );

        $data = $this->validateArticle($request, false);

        $newPath = null;
        $oldPath = null;

        if ($request->hasFile('pdf')) {
            $newPath = $request->file('pdf')->store('articles', 'local');

            if (!$newPath) {
                abort(500, 'No se pudo guardar el nuevo archivo PDF.');
            }
        }

        try {
            $updatedArticle = DB::transaction(function () use (
                $request,
                $article,
                $data,
                $newPath,
                &$oldPath
            ) {
                $currentArticle = Article::query()
                    ->where('user_id', $request->user()->id)
                    ->lockForUpdate()
                    ->findOrFail($article);

                abort_unless(
                    $currentArticle->status === 'borrador',
                    409,
                    'Solo puedes editar artículos que estén en borrador.'
                );

                $currentArticle->title = $data['title'];
                $currentArticle->summary = $data['summary'];
                $currentArticle->category_id = $data['category_id'];

                if ($newPath !== null) {
                    $oldPath = $currentArticle->pdf_path;
                    $currentArticle->pdf_path = $newPath;
                }

                $currentArticle->save();

                return $currentArticle;
            });
        } catch (\Throwable $exception) {
            if ($newPath !== null) {
                $this->deletePdf($newPath);
            }

            throw $exception;
        }

        if ($oldPath !== null && $oldPath !== $newPath) {
            $this->deletePdf($oldPath);
        }

        return response()->json([
            'message' => 'Los cambios del borrador se guardaron correctamente.',
            'data' => $updatedArticle->load('category:id,name'),
        ]);
    }

    public function submit(
        Request $request,
        int $article
    ): JsonResponse {
        $submittedArticle = DB::transaction(function () use (
            $request,
            $article
        ) {
            $currentArticle = Article::query()
                ->where('user_id', $request->user()->id)
                ->lockForUpdate()
                ->findOrFail($article);

            abort_unless(
                $currentArticle->status === 'borrador',
                409,
                'Solo puedes enviar a revisión artículos que estén en borrador.'
            );

            abort_unless(
                Storage::disk('local')->exists($currentArticle->pdf_path),
                422,
                'No se encontró el PDF. Edita el borrador y vuelve a cargarlo.'
            );

            $currentArticle->status = 'pendiente';
            $currentArticle->save();

            return $currentArticle;
        });

        return response()->json([
            'message' => 'El artículo se envió a revisión correctamente.',
            'data' => $submittedArticle->load('category:id,name'),
        ]);
    }

    public function pdf(
        Request $request,
        int $article
    ): BinaryFileResponse {
        $ownedArticle = Article::query()
            ->where('user_id', $request->user()->id)
            ->findOrFail($article);

        abort_unless(
            Storage::disk('local')->exists($ownedArticle->pdf_path),
            404,
            'No se encontró el archivo PDF.'
        );

        return response()->file(
            Storage::disk('local')->path($ownedArticle->pdf_path),
            [
                'Content-Type' => 'application/pdf',
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ]
        );
    }

    private function validateArticle(
        Request $request,
        bool $creating
    ): array {
        foreach (['title', 'summary'] as $field) {
            if (is_string($request->input($field))) {
                $request->merge([
                    $field => trim($request->input($field)),
                ]);
            }
        }

        return $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'summary' => ['required', 'string', 'max:1500'],
            'category_id' => [
                'required',
                'integer',
                'exists:categories,id',
            ],
            'pdf' => [
                $creating ? 'required' : 'nullable',
                'file',
                'mimes:pdf',
                'max:10240',
            ],
        ], [
            'title.required' => 'Escribe el título del artículo.',
            'title.max' => 'El título no puede superar los 180 caracteres.',
            'summary.required' => 'Escribe una descripción del artículo.',
            'summary.max' => 'La descripción no puede superar los 1500 caracteres.',
            'category_id.required' => 'Selecciona una categoría.',
            'category_id.integer' => 'Selecciona una categoría válida.',
            'category_id.exists' => 'La categoría seleccionada no está disponible.',
            'pdf.required' => 'Selecciona un archivo PDF.',
            'pdf.file' => 'Selecciona un archivo válido.',
            'pdf.mimes' => 'El archivo debe estar en formato PDF.',
            'pdf.max' => 'El PDF no puede superar los 10 MB.',
            'pdf.uploaded' => 'No se pudo subir el PDF. Comprueba el límite de carga configurado en PHP.',
        ]);
    }

    private function deletePdf(string $path): void
    {
        try {
            if (!Storage::disk('local')->delete($path)) {
                report(new \RuntimeException(
                    'No se pudo eliminar un PDF del almacenamiento.'
                ));
            }
        } catch (\Throwable $exception) {
            report($exception);
        }
    }
}