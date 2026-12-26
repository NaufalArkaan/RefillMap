<?php

use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\RefillPointController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| RefillMap Core API Routes (Agent 01 — Backend Foundation & Core API)
|--------------------------------------------------------------------------
|
| Public endpoints expose only active and verified refill points.
| Authenticated admins calling GET /refill-points with a Bearer token
| may access all locations and apply is_active / is_verified filters.
|
| Agent 03 (Mail) will register:
|   - POST /register, POST /login, POST /logout, GET /user
|   - GET/POST/PUT/DELETE /reports, PATCH /reports/{id}/status
|   - GET /dashboard/stats
|   - GET /users
|
*/

// Public Core Directory Endpoints
Route::get('/refill-points', [RefillPointController::class, 'index'])
    ->name('api.refill-points.index');
Route::get('/refill-points/{id}', [RefillPointController::class, 'show'])
    ->whereNumber('id')
    ->name('api.refill-points.show');

Route::get('/categories', [CategoryController::class, 'index'])
    ->name('api.categories.index');
Route::get('/categories/{id}', [CategoryController::class, 'show'])
    ->whereNumber('id')
    ->name('api.categories.show');

// Protected Admin Management Endpoints (Sanctum + Admin Role)
Route::middleware(['auth:sanctum', 'admin'])->group(function (): void {
    Route::post('/refill-points', [RefillPointController::class, 'store'])
        ->name('api.refill-points.store');
    Route::put('/refill-points/{id}', [RefillPointController::class, 'update'])
        ->whereNumber('id')
        ->name('api.refill-points.update');
    Route::delete('/refill-points/{id}', [RefillPointController::class, 'destroy'])
        ->whereNumber('id')
        ->name('api.refill-points.destroy');

    Route::post('/categories', [CategoryController::class, 'store'])
        ->name('api.categories.store');
    Route::put('/categories/{id}', [CategoryController::class, 'update'])
        ->whereNumber('id')
        ->name('api.categories.update');
    Route::delete('/categories/{id}', [CategoryController::class, 'destroy'])
        ->whereNumber('id')
        ->name('api.categories.destroy');
});
