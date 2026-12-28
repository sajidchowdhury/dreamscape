<?php

namespace App\Services;

use App\Models\Building;
use App\Models\City;
use App\Models\Floor;
use App\Models\Property;
use App\Models\Unit;
use Illuminate\Support\Collection;

class PropertyService
{
    /**
     * Properties shown in the experience: published listings plus the clearly
     * labeled prototype content (drafts stay internal to Filament).
     */
    public function forCity(City $city): Collection
    {
        return Property::query()
            ->where('city_id', $city->id)
            ->whereIn('status', ['published', 'prototype'])
            ->orderBy('title')
            ->get();
    }

    public function find(int $id): ?Property
    {
        return Property::query()
            ->whereIn('status', ['published', 'prototype'])
            ->with([
                'city',
                'buildings.floors.units' => function ($query): void {
                    /** @var \Illuminate\Database\Eloquent\Builder $query */
                    $query->orderBy('number');
                },
            ])
            ->find($id);
    }

    public function buildingById(Building $building): Building
    {
        return $building->load([
            'property.city',
            'floors.units' => function ($query): void {
                /** @var \Illuminate\Database\Eloquent\Builder $query */
                $query->orderBy('number');
            },
        ]);
    }

    public function floorById(Floor $floor): Floor
    {
        return $floor->load('building.property.city', 'units');
    }

    public function unitById(Unit $unit): Unit
    {
        return $unit->load('floor.building.property.city');
    }
}
