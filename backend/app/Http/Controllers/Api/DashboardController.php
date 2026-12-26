<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\RefillPoint;
use App\Models\Report;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    use ApiResponse;

    /**
     * Return real-time system statistics from MySQL for the admin dashboard.
     */
    public function stats(): JsonResponse
    {
        $stats = [
            'total_refill_points' => RefillPoint::query()->count(),
            'total_categories' => Category::query()->count(),
            'total_users' => User::query()->count(),
            'total_reports' => Report::query()->count(),
            'pending_reports' => Report::query()
                ->where('status', Report::STATUS_PENDING)
                ->count(),
        ];

        return $this->successResponse($stats, 'Statistik dashboard berhasil diambil');
    }
}
