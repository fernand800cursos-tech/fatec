<?php

use App\Http\Controllers\Admin\GalleryController;
use App\Http\Controllers\PublicGalleryController;
use Illuminate\Support\Facades\Route;

// Administración de la galería.

Route::prefix('admin/galeria')
    ->middleware(['auth:sanctum', 'role:administrador'])
    ->group(function () {
        Route::get(
            '/albumes',
            [GalleryController::class, 'index']
        );

        Route::post(
            '/albumes',
            [GalleryController::class, 'store']
        );

        Route::get(
            '/albumes/{album}',
            [GalleryController::class, 'show']
        )->whereNumber('album');

        Route::put(
            '/albumes/{album}',
            [GalleryController::class, 'update']
        )->whereNumber('album');

        Route::delete(
            '/albumes/{album}',
            [GalleryController::class, 'destroy']
        )->whereNumber('album');

        Route::post(
            '/albumes/{album}/fotos',
            [GalleryController::class, 'uploadPhotos']
        )->whereNumber('album');

        Route::put(
            '/albumes/{album}/fotos/{photo}',
            [GalleryController::class, 'updatePhoto']
        )
            ->whereNumber('album')
            ->whereNumber('photo');

        Route::delete(
            '/albumes/{album}/fotos/{photo}',
            [GalleryController::class, 'deletePhoto']
        )
            ->whereNumber('album')
            ->whereNumber('photo');
    });

// Galería pública.

Route::get(
    '/galeria/albumes',
    [PublicGalleryController::class, 'index']
);

Route::get(
    '/galeria/albumes/{album}',
    [PublicGalleryController::class, 'show']
)->whereNumber('album');