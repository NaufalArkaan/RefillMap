<?php

namespace App\Models;

use Database\Factories\ReportFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Report extends Model
{
    /** @use HasFactory<ReportFactory> */
    use HasFactory;

    public const TYPE_NOT_OPERATING = 'not_operating';

    public const TYPE_DAMAGED_FACILITY = 'damaged_facility';

    public const TYPE_INCORRECT_INFORMATION = 'incorrect_information';

    public const TYPE_UNAVAILABLE_WATER = 'unavailable_water';

    public const TYPE_OTHER = 'other';

    /**
     * Allowed report types defined by the ERD specification.
     *
     * @var list<string>
     */
    public const TYPES = [
        self::TYPE_NOT_OPERATING,
        self::TYPE_DAMAGED_FACILITY,
        self::TYPE_INCORRECT_INFORMATION,
        self::TYPE_UNAVAILABLE_WATER,
        self::TYPE_OTHER,
    ];

    public const STATUS_PENDING = 'pending';

    public const STATUS_IN_PROGRESS = 'in_progress';

    public const STATUS_RESOLVED = 'resolved';

    public const STATUS_REJECTED = 'rejected';

    /**
     * Allowed report statuses defined by the ERD specification.
     *
     * @var list<string>
     */
    public const STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_IN_PROGRESS,
        self::STATUS_RESOLVED,
        self::STATUS_REJECTED,
    ];

    /**
     * The model's default values for attributes.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => self::STATUS_PENDING,
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'refill_point_id',
        'report_type',
        'description',
        'photo',
        'status',
        'admin_note',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'refill_point_id' => 'integer',
        ];
    }

    /**
     * Get the user who submitted this report.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the refill point targeted by this report.
     *
     * @return BelongsTo<RefillPoint, $this>
     */
    public function refillPoint(): BelongsTo
    {
        return $this->belongsTo(RefillPoint::class);
    }

    /**
     * Determine whether the report is still in pending status.
     */
    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }
}
