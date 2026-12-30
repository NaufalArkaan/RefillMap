<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListCategoriesRequest;
use App\Http\Requests\StoreCategoryRequest;
use App\Http\Requests\UpdateCategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CategoryController extends Controller
{
    use ApiResponse;

    /**
     * List categories with optional search and pagination.
     */
    public function index(ListCategoriesRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $isAdmin = $request->user('sanctum')?->isAdmin() ?? false;
        $perPage = (int) ($validated['per_page'] ?? 15);
        $search = isset($validated['search']) ? trim($validated['search']) : '';

        $query = Category::query()
            ->withCount([
                'refillPoints' => function (Builder $countQuery) use ($isAdmin): void {
                    if (! $isAdmin) {
                        $countQuery->where('is_active', true)->where('is_verified', true);
                    }
                },
            ])
            ->when($search !== '', function (Builder $builder) use ($search): void {
                $likeOperator = $builder->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';

                $builder->where(function (Builder $subQuery) use ($search, $likeOperator): void {
                    $subQuery->where('name', $likeOperator, "%{$search}%")
                        ->orWhere('description', $likeOperator, "%{$search}%");
                });
            })
            ->orderBy('name')
            ->orderBy('id');

        $paginator = $query->paginate($perPage);

        return $this->paginatedResponse(
            $paginator,
            CategoryResource::collection($paginator->items())->resolve(),
            'Data kategori berhasil diambil'
        );
    }

    /**
     * Show a single category by ID.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $isAdmin = $request->user('sanctum')?->isAdmin() ?? false;

        $category = Category::query()
            ->withCount([
                'refillPoints' => function (Builder $countQuery) use ($isAdmin): void {
                    if (! $isAdmin) {
                        $countQuery->where('is_active', true)->where('is_verified', true);
                    }
                },
            ])
            ->findOrFail($id);

        return $this->successResponse(
            (new CategoryResource($category))->resolve(),
            'Detail kategori berhasil diambil'
        );
    }

    /**
     * Create a new category (admin only).
     */
    public function store(StoreCategoryRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $category = DB::transaction(function () use ($validated): Category {
            return Category::query()->create([
                'name' => $validated['name'],
                'slug' => Category::generateUniqueSlug($validated['name']),
                'description' => $validated['description'] ?? null,
            ]);
        });

        return $this->successResponse(
            (new CategoryResource($category))->resolve(),
            'Kategori berhasil ditambahkan',
            201
        );
    }

    /**
     * Update an existing category (admin only).
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $category = Category::query()->findOrFail($id);

        /** @var UpdateCategoryRequest $formRequest */
        $formRequest = app(UpdateCategoryRequest::class);
        $validated = $formRequest->validated();

        $category = DB::transaction(function () use ($category, $validated): Category {
            $slug = $category->name !== $validated['name']
                ? Category::generateUniqueSlug($validated['name'], $category->id)
                : $category->slug;

            $category->update([
                'name' => $validated['name'],
                'slug' => $slug,
                'description' => array_key_exists('description', $validated)
                    ? $validated['description']
                    : $category->description,
            ]);

            return $category->fresh();
        });

        return $this->successResponse(
            (new CategoryResource($category))->resolve(),
            'Kategori berhasil diperbarui'
        );
    }

    /**
     * Delete a category if no refill points reference it (admin only).
     */
    public function destroy(int $id): JsonResponse
    {
        $category = Category::query()->findOrFail($id);

        try {
            $deleted = DB::transaction(function () use ($category): bool {
                if ($category->refillPoints()->exists()) {
                    return false;
                }

                $category->delete();

                return true;
            });
        } catch (QueryException $e) {
            if (in_array((string) $e->getCode(), ['23000', '23503'], true)) {
                return $this->errorResponse(
                    'Kategori tidak dapat dihapus karena masih digunakan oleh lokasi isi ulang',
                    409
                );
            }

            throw $e;
        }

        if (! $deleted) {
            return $this->errorResponse(
                'Kategori tidak dapat dihapus karena masih digunakan oleh lokasi isi ulang',
                409
            );
        }

        return $this->successResponse(null, 'Kategori berhasil dihapus');
    }
}
