<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class City extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug',
        'name',
        'name_bn',
        'country_code',
        'division',
        'latitude',
        'longitude',
        'display_priority',
        'is_visible',
        'scene_config',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
        'display_priority' => 'integer',
        'is_visible' => 'boolean',
        'scene_config' => 'array',
    ];

    public function scopeVisible(Builder $query): Builder
    {
        return $query->where('is_visible', true);
    }

    public function geographicLocations(): HasMany
    {
        return $this->hasMany(GeographicLocation::class);
    }

    public function assets(): HasMany
    {
        return $this->hasMany(CityAsset::class);
    }

    public function pointsOfInterest(): HasMany
    {
        return $this->hasMany(PointOfInterest::class);
    }

    public function properties(): HasMany
    {
        return $this->hasMany(Property::class);
    }
}
