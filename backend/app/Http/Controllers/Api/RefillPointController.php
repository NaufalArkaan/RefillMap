<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListRefillPointsRequest;
use App\Http\Requests\StoreRefillPointRequest;
use App\Http\Requests\UpdateRefillPointRequest;
use App\Http\Resources\RefillPointResource;
use App\Models\RefillPoint;
use App\Traits\ApiResponse;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class RefillPointController extends Controller
{
    use ApiResponse;

    /**
     * List refill points with search, category filter, admin status filters, and pagination.
     *
     * Guests and regular users only receive active and verified locations.
     * Authenticated admins can view all locations and filter by is_active / is_verified.
     */
    public function index(ListRefillPointsRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $isAdmin = $request->user('sanctum')?->isAdmin() ?? false;
        $perPage = (int) ($validated['per_page'] ?? 10);

        $query = RefillPoint::query()
            ->with('category')
            ->search($validated['search'] ?? null)
            ->when(
                isset($validated['category_id']),
                fn ($builder) => $builder->where('category_id', (int) $validated['category_id'])
            );

        if ($isAdmin) {
            if (array_key_exists('is_active', $validated) && $validated['is_active'] !== null) {
                $query->where('is_active', (bool) $validated['is_active']);
            }

            if (array_key_exists('is_verified', $validated) && $validated['is_verified'] !== null) {
                $query->where('is_verified', (bool) $validated['is_verified']);
            }
        } else {
            $query->publiclyVisible();
        }

        $paginator = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return $this->paginatedResponse(
            $paginator,
            RefillPointResource::collection($paginator->items())->resolve(),
            'Data lokasi berhasil diambil'
        );
    }

    /**
     * Show a single refill point detail.
     *
     * Non-admin callers cannot access inactive or unverified locations (returns 404).
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $isAdmin = $request->user('sanctum')?->isAdmin() ?? false;

        $refillPoint = RefillPoint::query()
            ->with('category')
            ->findOrFail($id);

        if (! $isAdmin && ! $refillPoint->isPubliclyVisible()) {
            return $this->errorResponse('Data tidak ditemukan', 404);
        }

        return $this->successResponse(
            (new RefillPointResource($refillPoint))->resolve(),
            'Detail lokasi berhasil diambil'
        );
    }

    /**
     * Create a new refill point (admin only).
     */
    public function store(StoreRefillPointRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $disk = (string) config('filesystems.uploads_disk', 'public');
        $imagePath = null;

        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('refill-points', $disk);
        }

        try {
            $refillPoint = DB::transaction(function () use ($validated, $imagePath): RefillPoint {
                $point = RefillPoint::query()->create([
                    'category_id' => (int) $validated['category_id'],
                    'name' => $validated['name'],
                    'slug' => RefillPoint::generateUniqueSlug($validated['name']),
                    'description' => $validated['description'] ?? null,
                    'address' => $validated['address'],
                    'latitude' => (float) $validated['latitude'],
                    'longitude' => (float) $validated['longitude'],
                    'operating_hours' => $validated['operating_hours'] ?? null,
                    'facilities' => $validated['facilities'] ?? null,
                    'image' => $imagePath,
                    'is_active' => array_key_exists('is_active', $validated)
                        ? (bool) $validated['is_active']
                        : true,
                    'is_verified' => array_key_exists('is_verified', $validated)
                        ? (bool) $validated['is_verified']
                        : false,
                ]);

                return $point->load('category');
            });
        } catch (\Throwable $e) {
            if ($imagePath !== null && Storage::disk($disk)->exists($imagePath)) {
                Storage::disk($disk)->delete($imagePath);
            }

            throw $e;
        }

        return $this->successResponse(
            (new RefillPointResource($refillPoint))->resolve(),
            'Lokasi berhasil ditambahkan',
            201
        );
    }

    /**
     * Update an existing refill point (admin only).
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $refillPoint = RefillPoint::query()->findOrFail($id);

        /** @var UpdateRefillPointRequest $formRequest */
        $formRequest = app(UpdateRefillPointRequest::class);
        $validated = $formRequest->validated();

        $disk = (string) config('filesystems.uploads_disk', 'public');
        $oldImage = $refillPoint->image;
        $newUploadedImage = null;
        $shouldRemoveImage = (bool) ($validated['remove_image'] ?? false)
            || (array_key_exists('image', $validated) && $validated['image'] === null && ! $request->hasFile('image'));

        if ($request->hasFile('image')) {
            $newUploadedImage = $request->file('image')->store('refill-points', $disk);
        }

        try {
            $refillPoint = DB::transaction(function () use ($refillPoint, $validated, $newUploadedImage, $shouldRemoveImage): RefillPoint {
                $slug = $refillPoint->name !== $validated['name']
                    ? RefillPoint::generateUniqueSlug($validated['name'], $refillPoint->id)
                    : $refillPoint->slug;

                $payload = [
                    'category_id' => (int) $validated['category_id'],
                    'name' => $validated['name'],
                    'slug' => $slug,
                    'description' => array_key_exists('description', $validated)
                        ? $validated['description']
                        : $refillPoint->description,
                    'address' => $validated['address'],
                    'latitude' => (float) $validated['latitude'],
                    'longitude' => (float) $validated['longitude'],
                    'operating_hours' => array_key_exists('operating_hours', $validated)
                        ? $validated['operating_hours']
                        : $refillPoint->operating_hours,
                    'facilities' => array_key_exists('facilities', $validated)
                        ? $validated['facilities']
                        : $refillPoint->facilities,
                    'is_active' => array_key_exists('is_active', $validated)
                        ? (bool) $validated['is_active']
                        : $refillPoint->is_active,
                    'is_verified' => array_key_exists('is_verified', $validated)
                        ? (bool) $validated['is_verified']
                        : $refillPoint->is_verified,
                ];

                if ($newUploadedImage !== null) {
                    $payload['image'] = $newUploadedImage;
                } elseif ($shouldRemoveImage) {
                    $payload['image'] = null;
                }

                $refillPoint->update($payload);

                return $refillPoint->fresh(['category']);
            });
        } catch (\Throwable $e) {
            if ($newUploadedImage !== null && Storage::disk($disk)->exists($newUploadedImage)) {
                Storage::disk($disk)->delete($newUploadedImage);
            }

            throw $e;
        }

        if (
            ($newUploadedImage !== null || $shouldRemoveImage)
            && $oldImage !== null
            && str_starts_with($oldImage, 'refill-points/')
            && ! str_contains($oldImage, '..')
            && Storage::disk($disk)->exists($oldImage)
        ) {
            Storage::disk($disk)->delete($oldImage);
        }

        return $this->successResponse(
            (new RefillPointResource($refillPoint))->resolve(),
            'Lokasi berhasil diperbarui'
        );
    }

    /**
     * Delete a refill point if no reports reference it (admin only).
     */
    public function destroy(int $id): JsonResponse
    {
        $refillPoint = RefillPoint::query()->findOrFail($id);
        $disk = (string) config('filesystems.uploads_disk', 'public');
        $imageToDelete = $refillPoint->image;

        try {
            $deleted = DB::transaction(function () use ($refillPoint): bool {
                if ($refillPoint->reports()->exists()) {
                    return false;
                }

                $refillPoint->delete();

                return true;
            });
        } catch (QueryException $e) {
            if (in_array((string) $e->getCode(), ['23000', '23503'], true)) {
                return $this->errorResponse(
                    'Lokasi tidak dapat dihapus karena masih memiliki laporan terkait',
                    409
                );
            }

            throw $e;
        }

        if (! $deleted) {
            return $this->errorResponse(
                'Lokasi tidak dapat dihapus karena masih memiliki laporan terkait',
                409
            );
        }

        if (
            $imageToDelete !== null
            && str_starts_with($imageToDelete, 'refill-points/')
            && ! str_contains($imageToDelete, '..')
            && Storage::disk($disk)->exists($imageToDelete)
        ) {
            Storage::disk($disk)->delete($imageToDelete);
        }

        return $this->successResponse(null, 'Lokasi berhasil dihapus');
    }
}
