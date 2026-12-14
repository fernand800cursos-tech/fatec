<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\Category;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => Category::query()
                ->orderBy('name')
                ->get(['id', 'name', 'description']),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $category = Category::create(
            $this->validateData($request)
        );

        return response()->json([
            'message' => 'Categoría creada correctamente.',
            'data' => $category,
        ], 201);
    }

    public function show(Category $category): JsonResponse
    {
        return response()->json([
            'data' => $category,
        ]);
    }

    public function update(
        Request $request,
        Category $category
    ): JsonResponse {
        $category->update(
            $this->validateData($request, $category)
        );

        return response()->json([
            'message' => 'Categoría actualizada correctamente.',
            'data' => $category->fresh(),
        ]);
    }

    public function destroy(Category $category): JsonResponse
    {
        if (
            Article::where('category_id', $category->id)->exists()
        ) {
            return $this->categoryInUse();
        }

        try {
            $category->delete();
        } catch (QueryException $exception) {
            // Protege también si se creó un artículo
            // entre la comprobación y la eliminación.
            if (
                (int) ($exception->errorInfo[1] ?? 0) === 1451
            ) {
                return $this->categoryInUse();
            }

            throw $exception;
        }

        return response()->json([
            'message' => 'Categoría eliminada correctamente.',
        ]);
    }

    private function categoryInUse(): JsonResponse
    {
        return response()->json([
            'message' => 'No puedes eliminar una categoría que tiene artículos asociados.',
        ], 409);
    }

    private function validateData(
        Request $request,
        ?Category $category = null
    ): array {
        if (is_string($request->input('name'))) {
            $request->merge([
                'name' => trim($request->input('name')),
            ]);
        }

        $uniqueName = Rule::unique('categories', 'name');

        if ($category) {
            $uniqueName->ignore($category);
        }

        return $request->validate([
            'name' => [
                'required',
                'string',
                'max:100',
                $uniqueName,
            ],
            'description' => [
                'nullable',
                'string',
                'max:1000',
            ],
        ], [
            'name.required' => 'Escribe el nombre de la categoría.',
            'name.max' => 'El nombre admite hasta 100 caracteres.',
            'name.unique' => 'Ya existe una categoría con este nombre.',
            'description.max' => 'La descripción admite hasta 1000 caracteres.',
        ]);
    }
}