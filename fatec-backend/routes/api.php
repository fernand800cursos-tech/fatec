<?php

use App\Http\Controllers\Admin\ArticleController as AdminArticleController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\CourseAttendanceController;
use App\Http\Controllers\Admin\CourseController;
use App\Http\Controllers\Admin\CourseImageController;
use App\Http\Controllers\Admin\EventController;
use App\Http\Controllers\Admin\EventImageController;
use App\Http\Controllers\Admin\WriterController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CourseRegistrationController;
use App\Http\Controllers\PublicArticleController;
use App\Http\Controllers\PublicCourseController;
use App\Http\Controllers\PublicEventController;
use App\Http\Controllers\Writer\ArticleController;
use App\Http\Controllers\Writer\ProfileController;
use App\Http\Controllers\WriterPasswordController;
use App\Models\Category;
use Illuminate\Support\Facades\Route;

Route::get('/estado', function () {
    return response()->json([
        'nombre' => 'FATEC',
        'descripcion' => 'Faro Teológico en Contexto',
        'mensaje' => 'La API está funcionando correctamente.',
    ]);
});

// Autenticación

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:5,1');

    Route::post(
        '/writer-password',
        [WriterPasswordController::class, 'store']
    )->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

// Administrador

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'role:administrador'])
    ->group(function () {
        Route::get('/resumen', function () {
            return response()->json([
                'message' => 'Acceso al panel administrativo autorizado.',
            ]);
        });

        Route::apiResource('categories', CategoryController::class);

        // Escritores

        Route::get('/writers', [WriterController::class, 'index']);
        Route::post('/writers', [WriterController::class, 'store']);

        Route::put(
            '/writers/{user}',
            [WriterController::class, 'update']
        )->whereNumber('user');

        Route::delete(
            '/writers/{user}',
            [WriterController::class, 'destroy']
        )->whereNumber('user');

        Route::post(
            '/writers/{user}/invite',
            [WriterController::class, 'invite']
        )
            ->whereNumber('user')
            ->middleware('throttle:10,1');

        // Artículos

        Route::get('/articulos', [AdminArticleController::class, 'index']);

        Route::get(
            '/articulos/{article}/pdf',
            [AdminArticleController::class, 'pdf']
        )->whereNumber('article');

        Route::post(
            '/articulos/{article}/publicar',
            [AdminArticleController::class, 'publish']
        )->whereNumber('article');

        Route::post(
            '/articulos/{article}/devolver',
            [AdminArticleController::class, 'returnToDraft']
        )->whereNumber('article');

        Route::delete(
            '/articulos/{article}',
            [AdminArticleController::class, 'destroy']
        )->whereNumber('article');

        // Cursos

        Route::apiResource('cursos', CourseController::class)
            ->parameters(['cursos' => 'course']);

        Route::post(
            '/cursos/{course}/imagen',
            [CourseImageController::class, 'store']
        )->whereNumber('course');

        Route::delete(
            '/cursos/{course}/imagen',
            [CourseImageController::class, 'destroy']
        )->whereNumber('course');

        // Inscripciones a cursos

        Route::get(
            '/inscripciones',
            [CourseRegistrationController::class, 'index']
        );

        Route::put(
            '/inscripciones/{registration}',
            [CourseRegistrationController::class, 'update']
        )->whereNumber('registration');

        Route::delete(
            '/inscripciones/{registration}',
            [CourseRegistrationController::class, 'destroy']
        )->whereNumber('registration');

        Route::get(
            '/inscripciones/{registration}/comprobante',
            [CourseRegistrationController::class, 'receipt']
        )->whereNumber('registration');

        Route::patch(
            '/inscripciones/{registration}/pago',
            [CourseRegistrationController::class, 'reviewPayment']
        )->whereNumber('registration');

        // Reportes de asistencia

        Route::get(
            '/asistencia/cursos',
            [CourseAttendanceController::class, 'index']
        );

        Route::get(
            '/asistencia/{course}',
            [CourseAttendanceController::class, 'show']
        )->whereNumber('course');

        // Eventos

        Route::apiResource('eventos', EventController::class)
            ->parameters(['eventos' => 'event']);

        Route::post(
            '/eventos/{event}/imagen',
            [EventImageController::class, 'store']
        )->whereNumber('event');

        Route::delete(
            '/eventos/{event}/imagen',
            [EventImageController::class, 'destroy']
        )->whereNumber('event');
    });

// Escritor

Route::prefix('escritor')
    ->middleware(['auth:sanctum', 'role:escritor'])
    ->group(function () {
        Route::get('/resumen', function () {
            return response()->json([
                'message' => 'Acceso autorizado al panel del escritor.',
            ]);
        });

        Route::get('/perfil', [ProfileController::class, 'show']);
        Route::post('/perfil', [ProfileController::class, 'update']);

        Route::get('/categorias', function () {
            return response()->json([
                'data' => Category::query()
                    ->orderBy('name')
                    ->get(['id', 'name']),
            ]);
        });

        Route::get('/articulos', [ArticleController::class, 'index']);
        Route::post('/articulos', [ArticleController::class, 'store']);

        Route::post(
            '/articulos/{article}',
            [ArticleController::class, 'update']
        )->whereNumber('article');

        Route::post(
            '/articulos/{article}/enviar',
            [ArticleController::class, 'submit']
        )->whereNumber('article');

        Route::get(
            '/articulos/{article}/pdf',
            [ArticleController::class, 'pdf']
        )->whereNumber('article');
    });

// Artículos públicos

Route::prefix('articulos')->group(function () {
    Route::get('/categorias', [PublicArticleController::class, 'categories']);
    Route::get('/', [PublicArticleController::class, 'index']);

    Route::get(
        '/{article}/pdf',
        [PublicArticleController::class, 'pdf']
    )->whereNumber('article');

    Route::get(
        '/{article}',
        [PublicArticleController::class, 'show']
    )->whereNumber('article');
});

// Cursos públicos

Route::get('/cursos', [PublicCourseController::class, 'index']);

Route::get(
    '/cursos/{course}',
    [PublicCourseController::class, 'show']
)->whereNumber('course');

Route::post(
    '/cursos/{course}/inscripciones',
    [CourseRegistrationController::class, 'store']
)
    ->whereNumber('course')
    ->middleware('throttle:10,1');

// Eventos públicos

Route::get('/eventos', [PublicEventController::class, 'index']);

Route::get(
    '/eventos/{event}',
    [PublicEventController::class, 'show']
)->whereNumber('event');
require __DIR__ . '/gallery.php';
require __DIR__ . '/institution.php';