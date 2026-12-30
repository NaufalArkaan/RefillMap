<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListReportsRequest;
use App\Http\Requests\StoreReportRequest;
use App\Http\Requests\UpdateReportRequest;
use App\Http\Requests\UpdateReportStatusRequest;
use App\Http\Resources\ReportResource;
use App\Models\Report;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

class ReportController extends Controller
{
    use ApiResponse;

    /**
     * List reports according to caller role with filter, search, and pagination.
     *
     * Standard users strictly receive only their own reports.
     * Administrators receive all reports across the system.
     */
    public function index(ListReportsRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        Gate::authorize('viewAny', Report::class);

        $validated = $request->validated();
        $perPage = (int) ($validated['per_page'] ?? 10);
        $search = isset($validated['search']) ? trim($validated['search']) : '';
        $isAdmin = $user->isAdmin();

        $query = Report::query()
            ->with(['user', 'refillPoint'])
            ->when(! $isAdmin, fn (Builder $builder) => $builder->where('user_id', $user->id))
            ->when(
                isset($validated['status']),
                fn (Builder $builder) => $builder->where('status', $validated['status'])
            )
            ->when(
                isset($validated['report_type']),
                fn (Builder $builder) => $builder->where('report_type', $validated['report_type'])
            )
            ->when(
                isset($validated['refill_point_id']),
                fn (Builder $builder) => $builder->where('refill_point_id', (int) $validated['refill_point_id'])
            )
            ->when($search !== '', function (Builder $builder) use ($search, $isAdmin): void {
                $likeOperator = $builder->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';

                $builder->where(function (Builder $subQuery) use ($search, $isAdmin, $likeOperator): void {
                    $subQuery->where('description', $likeOperator, "%{$search}%")
                        ->orWhere('admin_note', $likeOperator, "%{$search}%")
                        ->orWhereHas('refillPoint', function (Builder $pointQuery) use ($search, $likeOperator): void {
                            $pointQuery->where('name', $likeOperator, "%{$search}%")
                                ->orWhere('address', $likeOperator, "%{$search}%");
                        });

                    if ($isAdmin) {
                        $subQuery->orWhereHas('user', function (Builder $userQuery) use ($search, $likeOperator): void {
                            $userQuery->where('name', $likeOperator, "%{$search}%")
                                ->orWhere('email', $likeOperator, "%{$search}%");
                        });
                    }
                });
            })
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        $paginator = $query->paginate($perPage);

        return $this->paginatedResponse(
            $paginator,
            ReportResource::collection($paginator->items())->resolve(),
            'Data laporan berhasil diambil'
        );
    }

    /**
     * Show a single report detail (owner or admin only).
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $report = Report::query()
            ->with(['user', 'refillPoint'])
            ->findOrFail($id);

        Gate::authorize('view', $report);

        return $this->successResponse(
            (new ReportResource($report))->resolve(),
            'Detail laporan berhasil diambil'
        );
    }

    /**
     * Create a new report for a refill point.
     *
     * New reports always start with 'pending' status and null admin_note.
     */
    public function store(StoreReportRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        Gate::authorize('create', Report::class);

        $validated = $request->validated();
        $disk = (string) config('filesystems.uploads_disk', 'public');
        $photoPath = null;

        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store('reports', $disk);
        }

        try {
            $report = DB::transaction(function () use ($user, $validated, $photoPath): Report {
                $created = Report::query()->create([
                    'user_id' => $user->id,
                    'refill_point_id' => (int) $validated['refill_point_id'],
                    'report_type' => $validated['report_type'],
                    'description' => $validated['description'],
                    'photo' => $photoPath,
                    'status' => Report::STATUS_PENDING,
                    'admin_note' => null,
                ]);

                return $created->load(['user', 'refillPoint']);
            });
        } catch (\Throwable $e) {
            if ($photoPath !== null && Storage::disk($disk)->exists($photoPath)) {
                Storage::disk($disk)->delete($photoPath);
            }

            throw $e;
        }

        return $this->successResponse(
            (new ReportResource($report))->resolve(),
            'Laporan berhasil dikirim',
            201
        );
    }

    /**
     * Update an existing report (owner only, while status is still 'pending').
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $report = Report::query()->findOrFail($id);

        Gate::authorize('update', $report);

        /** @var UpdateReportRequest $formRequest */
        $formRequest = app(UpdateReportRequest::class);
        $validated = $formRequest->validated();

        $disk = (string) config('filesystems.uploads_disk', 'public');
        $oldPhoto = $report->photo;
        $newUploadedPhoto = null;
        $shouldRemovePhoto = (bool) ($validated['remove_photo'] ?? false);

        if ($request->hasFile('photo')) {
            $newUploadedPhoto = $request->file('photo')->store('reports', $disk);
        }

        try {
            $report = DB::transaction(function () use ($report, $validated, $newUploadedPhoto, $shouldRemovePhoto): Report {
                $payload = [
                    'refill_point_id' => array_key_exists('refill_point_id', $validated)
                        ? (int) $validated['refill_point_id']
                        : $report->refill_point_id,
                    'report_type' => $validated['report_type'],
                    'description' => $validated['description'],
                ];

                if ($newUploadedPhoto !== null) {
                    $payload['photo'] = $newUploadedPhoto;
                } elseif ($shouldRemovePhoto) {
                    $payload['photo'] = null;
                }

                $report->update($payload);

                return $report->fresh(['user', 'refillPoint']);
            });
        } catch (\Throwable $e) {
            if ($newUploadedPhoto !== null && Storage::disk($disk)->exists($newUploadedPhoto)) {
                Storage::disk($disk)->delete($newUploadedPhoto);
            }

            throw $e;
        }

        if (
            ($newUploadedPhoto !== null || $shouldRemovePhoto)
            && $oldPhoto !== null
            && str_starts_with($oldPhoto, 'reports/')
            && ! str_contains($oldPhoto, '..')
            && Storage::disk($disk)->exists($oldPhoto)
        ) {
            Storage::disk($disk)->delete($oldPhoto);
        }

        return $this->successResponse(
            (new ReportResource($report))->resolve(),
            'Laporan berhasil diperbarui'
        );
    }

    /**
     * Delete an existing report (owner only, while status is still 'pending').
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $report = Report::query()->findOrFail($id);

        Gate::authorize('delete', $report);

        $disk = (string) config('filesystems.uploads_disk', 'public');
        $photoToDelete = $report->photo;

        DB::transaction(function () use ($report): void {
            $report->delete();
        });

        if (
            $photoToDelete !== null
            && str_starts_with($photoToDelete, 'reports/')
            && ! str_contains($photoToDelete, '..')
            && Storage::disk($disk)->exists($photoToDelete)
        ) {
            Storage::disk($disk)->delete($photoToDelete);
        }

        return $this->successResponse(null, 'Laporan berhasil dihapus');
    }

    /**
     * Update a report's status and optional admin note (admin only).
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $report = Report::query()->findOrFail($id);
        Gate::authorize('updateStatus', $report);

        /** @var UpdateReportStatusRequest $formRequest */
        $formRequest = app(UpdateReportStatusRequest::class);
        $validated = $formRequest->validated();

        $report = DB::transaction(function () use ($report, $validated): Report {
            $payload = [
                'status' => $validated['status'],
            ];

            if (array_key_exists('admin_note', $validated)) {
                $payload['admin_note'] = $validated['admin_note'];
            }

            $report->update($payload);

            return $report->fresh(['user', 'refillPoint']);
        });

        return $this->successResponse(
            (new ReportResource($report))->resolve(),
            'Status laporan berhasil diperbarui'
        );
    }
}
