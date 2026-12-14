<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PublicArticleController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json([
            'data' => Category::query()
                ->orderBy('name')
                ->get(['id', 'name']),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        if (is_string($request->input('q'))) {
            $request->merge([
                'q' => trim($request->input('q')),
            ]);
        }

        $data = $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
            'q' => ['nullable', 'string', 'max:100'],
            'category_id' => [
                'nullable',
                'integer',
                'exists:categories,id',
            ],
        ]);

        $query = Article::query()
            ->where('status', 'publicado')
            ->with([
                'category:id,name',
                'author:id,name,biography,photo_path',
            ])
            ->orderByDesc('id');

        if (!empty($data['q'])) {
            $query->where('title', 'like', '%' . $data['q'] . '%');
        }

        if (!empty($data['category_id'])) {
            $query->where('category_id', $data['category_id']);
        }

        $articles = $query->paginate(9);

        return response()->json([
            'data' => $articles->getCollection()
                ->map(fn (Article $article) => $this->publicData($article))
                ->values(),
            'meta' => [
                'current_page' => $articles->currentPage(),
                'last_page' => $articles->lastPage(),
                'total' => $articles->total(),
            ],
        ]);
    }

    public function show(int $article): JsonResponse
    {
        $currentArticle = Article::query()
            ->where('status', 'publicado')
            ->with([
                'category:id,name',
                'author:id,name,biography,photo_path',
            ])
            ->findOrFail($article);

        return response()->json([
            'data' => $this->publicData($currentArticle, true),
        ]);
    }

    public function pdf(int $article): BinaryFileResponse
    {
        $currentArticle = Article::query()
            ->where('status', 'publicado')
            ->findOrFail($article);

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

    private function publicData(
        Article $article,
        bool $includePdf = false
    ): array {
        $author = $article->author;

        $data = [
            'id' => $article->id,
            'title' => $article->title,
            'summary' => $article->summary,
            'category' => $article->category ? [
                'id' => $article->category->id,
                'name' => $article->category->name,
            ] : null,
            'author' => $author ? [
                'name' => $author->name,
                'biography' => $author->biography,
                'photo_url' => $author->photo_path
                    ? url(Storage::disk('public')->url($author->photo_path))
                    : null,
            ] : null,
        ];

        if ($includePdf) {
            $data['pdf_url'] = url(
                '/api/articulos/' . $article->id . '/pdf'
            );
        }

        return $data;
    }
}