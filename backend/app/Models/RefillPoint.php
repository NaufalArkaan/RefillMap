<?php

namespace App\Models;

use Database\Factories\RefillPointFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class RefillPoint extends Model
{
    /** @use HasFactory<RefillPointFactory> */
    use HasFactory;

    /**
     * The model's default values for attributes.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'is_active' => true,
        'is_verified' => false,
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'description',
        'address',
        'latitude',
        'longitude',
        'operating_hours',
        'facilities',
        'image',
        'is_active',
        'is_verified',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'category_id' => 'integer',
            'latitude' => 'float',
            'longitude' => 'float',
            'facilities' => 'array',
            'is_active' => 'boolean',
            'is_verified' => 'boolean',
        ];
    }

    /**
     * Get the category that owns this refill point.
     *
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * Get all reports submitted for this refill point.
     *
     * @return HasMany<Report, $this>
     */
    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    /**
     * Scope query to only publicly visible (active and verified) refill points.
     *
     * @param  Builder<RefillPoint>  $query
     * @return Builder<RefillPoint>
     */
    public function scopePubliclyVisible(Builder $query): Builder
    {
        return $query->where('is_active', true)->where('is_verified', true);
    }

    /**
     * Scope query to search refill points by name or address.
     *
     * @param  Builder<RefillPoint>  $query
     * @return Builder<RefillPoint>
     */
    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $term = $term !== null ? trim($term) : '';

        if ($term === '') {
            return $query;
        }

        $likeOperator = $query->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';

        return $query->where(function (Builder $subQuery) use ($term, $likeOperator): void {
            $subQuery->where('name', $likeOperator, "%{$term}%")
                ->orWhere('address', $likeOperator, "%{$term}%");
        });
    }

    /**
     * Determine whether this refill point is visible to public users.
     */
    public function isPubliclyVisible(): bool
    {
        return $this->is_active && $this->is_verified;
    }

    /**
     * Generate a unique URL-friendly slug for a refill point name.
     */
    public static function generateUniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $baseSlug = Str::limit(Str::slug($name), 165, '');
        if ($baseSlug === '') {
            $baseSlug = 'refill-point';
        }

        $slug = $baseSlug;
        $counter = 2;

        while (static::query()
            ->where('slug', $slug)
            ->when($ignoreId !== null, fn ($query) => $query->whereKeyNot($ignoreId))
            ->exists()
        ) {
            $slug = Str::limit($baseSlug, 165 - strlen((string) $counter) - 1, '').'-'.$counter;
            $counter++;
        }

        return $slug;
    }
}
