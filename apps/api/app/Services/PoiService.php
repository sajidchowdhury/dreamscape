<?php

namespace App\Services;

use App\Models\City;
use App\Models\PointOfInterest;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class PoiService
{
    /**
     * Real (OSM-sourced) POIs for a city. Cached briefly — the dataset only
     * changes when an admin edits it in Filament.
     */
    public function forCity(City $city): Collection
    {
        return Cache::remember(
            "api.v1.cities.{$city->slug}.pois",
            now()->addMinutes(5),
            function () use ($city): Collection {
                return PointOfInterest::query()
                    ->where('city_id', $city->id)
                    ->orderBy('kind')
                    ->orderBy('name')
                    ->get();
            },
        );
    }
}
