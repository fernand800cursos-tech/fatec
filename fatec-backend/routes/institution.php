<?php

use App\Http\Controllers\Admin\OrganizationSettingController;
use App\Http\Controllers\PublicOrganizationController;
use Illuminate\Support\Facades\Route;

// Información disponible para los visitantes.

Route::get(
    '/informacion',
    [PublicOrganizationController::class, 'show']
);

// Administración de la información institucional.

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'role:administrador'])
    ->group(function () {
        Route::get(
            '/informacion',
            [OrganizationSettingController::class, 'show']
        );

        Route::put(
            '/informacion',
            [OrganizationSettingController::class, 'update']
        );
    });