<?php

namespace Database\Factories;

use App\Models\RefillPoint;
use App\Models\Report;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Report>
 */
class ReportFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'refill_point_id' => RefillPoint::factory(),
            'report_type' => fake()->randomElement(Report::TYPES),
            'description' => fake()->sentence(12),
            'photo' => null,
            'status' => Report::STATUS_PENDING,
            'admin_note' => null,
        ];
    }

    /**
     * Set a specific report status.
     */
    public function status(string $status, ?string $adminNote = null): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => $status,
            'admin_note' => $adminNote,
        ]);
    }
}
