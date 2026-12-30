<?php

namespace App\Http\Resources;

use App\Models\RefillPoint;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/**
 * @mixin RefillPoint
 */
class RefillPointResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'category' => $this->whenLoaded('category', fn (): array => [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
            ]),
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'address' => $this->address,
            'latitude' => (float) $this->latitude,
            'longitude' => (float) $this->longitude,
            'operating_hours' => $this->operating_hours,
            'facilities' => $this->facilities ?? [],
            'image' => $this->resolveImageValue($this->image),
            'is_active' => (bool) $this->is_active,
            'is_verified' => (bool) $this->is_verified,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }

    /**
     * Resolve uploaded image path to a public S3 URL when using Object Storage,
     * while preserving relative paths for local public disk compatibility.
     */
    private function resolveImageValue(?string $path): ?string
    {
        if ($path === null || $path === '') {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        $disk = (string) config('filesystems.uploads_disk', 'public');
        if ($disk === 's3') {
            $baseUrl = rtrim((string) config('filesystems.disks.s3.url', ''), '/');
            if ($baseUrl !== '') {
                return $baseUrl.'/'.ltrim($path, '/');
            }

            return Storage::disk('s3')->url($path);
        }

        return $path;
    }
}
