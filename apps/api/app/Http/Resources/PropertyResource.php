<?php

namespace App\Http\Resources;

use App\Models\Building;
use App\Models\Floor;
use App\Models\Property;
use App\Models\Unit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Property
 */
class PropertyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $detailed = $this->relationLoaded('buildings');

        return [
            'id' => $this->id,
            'city_slug' => $this->city?->slug ?? null,
            'title' => $this->title,
            'status' => $this->status,
            'is_prototype' => $this->status === 'prototype',
            'description' => $this->description,

            // Detail payload only (show endpoint loads the nesting explicitly).
            'buildings' => $detailed
                ? $this->buildings->map(fn (Building $building): array => [
                    'id' => $building->id,
                    'name' => $building->name,
                    'coordinates' => $building->latitude === null || $building->longitude === null
                        ? null
                        : ['latitude' => (float) $building->latitude, 'longitude' => (float) $building->longitude],
                    'floors' => $building->relationLoaded('floors')
                        ? $building->floors->map(fn (Floor $floor): array => [
                            'id' => $floor->id,
                            'number' => (int) $floor->number,
                            'name' => $floor->name,
                            'units' => $floor->relationLoaded('units')
                                ? $floor->units->map(fn (Unit $unit): array => [
                                    'id' => $unit->id,
                                    'label' => $unit->label,
                                    'area_sq_m' => $unit->area_sq_m === null ? null : (float) $unit->area_sq_m,
                                    'bedrooms' => $unit->bedrooms,
                                    'status' => $unit->status,
                                ])->all()
                                : null,
                        ])->all()
                        : null,
                ])->all()
                : null,
        ];
    }
}
