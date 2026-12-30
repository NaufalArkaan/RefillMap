<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListUsersRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class UserController extends Controller
{
    use ApiResponse;

    /**
     * List registered users with optional search, role filter, and pagination (admin only).
     */
    public function index(ListUsersRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $perPage = (int) ($validated['per_page'] ?? 15);
        $search = isset($validated['search']) ? trim($validated['search']) : '';
        $role = $validated['role'] ?? null;

        $paginator = User::query()
            ->withCount('reports')
            ->when($search !== '', function (Builder $builder) use ($search): void {
                $likeOperator = $builder->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';

                $builder->where(function (Builder $subQuery) use ($search, $likeOperator): void {
                    $subQuery->where('name', $likeOperator, "%{$search}%")
                        ->orWhere('email', $likeOperator, "%{$search}%");
                });
            })
            ->when($role !== null, fn (Builder $builder) => $builder->where('role', $role))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return $this->paginatedResponse(
            $paginator,
            UserResource::collection($paginator->items())->resolve(),
            'Data pengguna berhasil diambil'
        );
    }
}
