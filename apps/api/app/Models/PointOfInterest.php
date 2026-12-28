<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PointOfInterest extends Model
{
    /**
     * The Phase 0 migration creates "points_of_interest"; Laravel's default
     * pluralization would guess "point_of_interests", so state it explicitly.
     */
    protected $table = 'points_of_interest';

    protected $fillable = [
        'city_id',
        'name',
        'kind',
        'latitude',
        'longitude',
        'meta',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
        'meta' => 'array',
    ];

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }
}
