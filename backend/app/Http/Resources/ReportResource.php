<?php

namespace App\Http\Resources;

use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Report
 */
class ReportResource extends JsonResource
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
            'user_id' => (int) $this->user_id,
            'refill_point_id' => (int) $this->refill_point_id,
            'user' => $this->whenLoaded('user', fn (): array => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
                'role' => $this->user->role,
            ]),
            'refill_point' => $this->whenLoaded('refillPoint', fn (): array => [
                'id' => $this->refillPoint->id,
                'name' => $this->refillPoint->name,
                'address' => $this->refillPoint->address,
                'slug' => $this->refillPoint->slug,
            ]),
            'report_type' => $this->report_type,
            'description' => $this->description,
            'photo' => $this->photo,
            'status' => $this->status,
            'admin_note' => $this->admin_note,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
