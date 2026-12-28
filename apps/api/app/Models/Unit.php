<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Phase 2 entity.
 */
class Unit extends Model
{
    protected $fillable = [
        'floor_id',
        'label',
        'area_sq_m',
        'bedrooms',
        'status',
    ];

    protected $casts = [
        'area_sq_m' => 'float',
        'bedrooms' => 'integer',
    ];

    public function floor(): BelongsTo
    {
        return $this->belongsTo(Floor::class);
    }
}
