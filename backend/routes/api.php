<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\RefillPointController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| RefillMap RESTful API Routes
|--------------------------------------------------------------------------
|
| Public endpoints expose only active and verified refill points, public
| categories, and guest authentication (register & login).
| Authenticated users manage their profile, session token, and own reports.
| Administrators manage refill points, categories, report statuses, users,
| and system dashboard statistics.
|
*/

// Public Authentication Endpoints
Route::middleware('throttle:20,1')->group(function (): void {
    Route::post('/register', [AuthController::class, 'register'])
        ->name('api.auth.register');
    Route::post('/login', [AuthController::class, 'login'])
        ->name('api.auth.login');
});

// Public Core Directory Endpoints
Route::middleware('throttle:120,1')->group(function (): void {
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
});

// Protected Authenticated Endpoints (Sanctum Personal Access Token)
Route::middleware(['auth:sanctum', 'throttle:120,1'])->group(function (): void {
    Route::post('/logout', [AuthController::class, 'logout'])
        ->name('api.auth.logout');
    Route::get('/user', [AuthController::class, 'me'])
        ->name('api.auth.me');
    Route::put('/user', [AuthController::class, 'updateProfile'])
        ->name('api.auth.update-profile');

    Route::get('/reports', [ReportController::class, 'index'])
        ->name('api.reports.index');
    Route::get('/reports/{id}', [ReportController::class, 'show'])
        ->whereNumber('id')
        ->name('api.reports.show');
    Route::post('/reports', [ReportController::class, 'store'])
        ->name('api.reports.store');
    Route::put('/reports/{id}', [ReportController::class, 'update'])
        ->whereNumber('id')
        ->name('api.reports.update');
    Route::delete('/reports/{id}', [ReportController::class, 'destroy'])
        ->whereNumber('id')
        ->name('api.reports.destroy');
});

// Protected Admin Management Endpoints (Sanctum + Admin Role)
Route::middleware(['auth:sanctum', 'admin', 'throttle:120,1'])->group(function (): void {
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

    Route::patch('/reports/{id}/status', [ReportController::class, 'updateStatus'])
        ->whereNumber('id')
        ->name('api.reports.update-status');

    Route::get('/dashboard/stats', [DashboardController::class, 'stats'])
        ->name('api.dashboard.stats');

    Route::get('/users', [UserController::class, 'index'])
        ->name('api.users.index');
});
