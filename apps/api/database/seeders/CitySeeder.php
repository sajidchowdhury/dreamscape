<?php

namespace Database\Seeders;

use App\Models\City;
use Illuminate\Database\Seeder;

class CitySeeder extends Seeder
{
    /**
     * Verified geographic anchors (standard GeoNames/OSM records).
     * Re-verified against source datasets by the geo build pipeline — docs/geo-sources.md.
     */
    public function run(): void
    {
        // Positional arguments: Laravel 13 renamed upsert()'s third parameter
        // ($updateColumns -> $update), so named arguments break across versions.
        City::query()->upsert([
            [
                'slug' => 'feni',
                'name' => 'Feni',
                'name_bn' => 'ফেনী',
                'country_code' => 'BD',
                'division' => 'Chattogram',
                'latitude' => 23.0159,
                'longitude' => 91.3976,
                'display_priority' => 10,
                'is_visible' => true,
                'scene_config' => null,
            ],
            [
                'slug' => 'dhaka',
                'name' => 'Dhaka',
                'name_bn' => 'ঢাকা',
                'country_code' => 'BD',
                'division' => 'Dhaka',
                'latitude' => 23.8103,
                'longitude' => 90.4125,
                'display_priority' => 20,
                'is_visible' => true,
                'scene_config' => null,
            ],
            [
                'slug' => 'chattogram',
                'name' => 'Chattogram',
                'name_bn' => 'চট্টগ্রাম',
                'country_code' => 'BD',
                'division' => 'Chattogram',
                'latitude' => 22.3569,
                'longitude' => 91.7832,
                'display_priority' => 30,
                'is_visible' => true,
                'scene_config' => null,
            ],
        ], ['slug'], [
            'name', 'name_bn', 'country_code', 'division', 'latitude', 'longitude', 'display_priority', 'is_visible', 'scene_config',
        ]);
    }
}
