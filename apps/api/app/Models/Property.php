<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Phase 2 entity: migrations exist now, business modules are built later (BUILD-PLAN §9.1).
 */
class Property extends Model
{
    protected $fillable = [
        'city_id',
        'title',
        'status',
        'description',
    ];

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function buildings(): HasMany
    {
        return $this->hasMany(Building::class);
    }
}
