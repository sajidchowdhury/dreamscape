<?php

namespace App\Services;

use App\Models\City;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class CityService
{
    public function visibleCities(): Collection
    {
        return Cache::remember('api.v1.cities', now()->addMinutes(5), function (): Collection {
            return City::query()
                ->visible()
                ->orderBy('display_priority')
                ->orderBy('name')
                ->get();
        });
    }

    public function visibleCityBySlug(string $slug): ?City
    {
        return City::query()
            ->visible()
            ->where('slug', $slug)
            ->first();
    }
}
