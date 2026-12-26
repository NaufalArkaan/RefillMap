<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\RefillPoint;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<RefillPoint>
 */
class RefillPointFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = 'Refill Station '.fake()->unique()->streetName();

        return [
            'category_id' => Category::factory(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'description' => '[Data Demo Pengujian] '.fake()->sentence(),
            'address' => fake()->address(),
            'latitude' => fake()->latitude(-8.05, -7.90),
            'longitude' => fake()->longitude(112.58, 112.68),
            'operating_hours' => '08:00 - 17:00',
            'facilities' => [
                'Free Drinking Water',
                'Bottle Refill',
            ],
            'image' => null,
            'is_active' => true,
            'is_verified' => true,
        ];
    }

    /**
     * Indicate that the refill point is verified.
     */
    public function verified(): static
    {
        return $this->state(fn (array $attributes): array => [
            'is_verified' => true,
        ]);
    }

    /**
     * Indicate that the refill point has not been verified yet.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes): array => [
            'is_verified' => false,
        ]);
    }

    /**
     * Indicate that the refill point is inactive.
     */
    public function inactive(): static
    {
        return $this->state(fn (array $attributes): array => [
            'is_active' => false,
        ]);
    }

    /**
     * Configure the model factory.
     */
    public function configure(): static
    {
        return $this->afterMaking(function (RefillPoint $point): void {
            if (! $point->slug) {
                $point->slug = RefillPoint::generateUniqueSlug($point->name);
            }
        });
    }
}
