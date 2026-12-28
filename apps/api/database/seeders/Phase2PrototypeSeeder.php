<?php

namespace Database\Seeders;

use App\Models\Building;
use App\Models\City;
use App\Models\Floor;
use App\Models\Property;
use App\Models\Unit;
use Illuminate\Database\Seeder;

/**
 * Prototype property content for the Phase 2 city environment (spec §13
 * temporary-asset policy): clearly labeled, watermarked in the UI, and never
 * presented as a real listing.
 *
 * Honesty rule: the prototype building has NO coordinates. Placing it on the
 * real map would fabricate geography — the 3D scene renders it as a floating
 * showroom object instead, and real listings replace it in a later phase.
 */
class Phase2PrototypeSeeder extends Seeder
{
    public function run(): void
    {
        $city = City::query()->where('slug', 'feni')->first();

        if ($city === null) {
            $this->command?->warn('Phase2PrototypeSeeder: city "feni" missing — run CitySeeder first.');

            return;
        }

        $property = Property::query()->updateOrCreate(
            [
                'city_id' => $city->id,
                'title' => 'Feni Riverside Residency (prototype)',
            ],
            [
                'status' => 'prototype',
                'description' => 'Prototype showcase content per the temporary-asset policy '
                    .'(spec §13). Not a real listing: floors and units demonstrate the '
                    .'property → building → floor → unit data model and the interior '
                    .'walkthrough prototype. Real inventory replaces this when actual '
                    .'listings are onboarded.',
            ],
        );

        $building = Building::query()->updateOrCreate(
            [
                'property_id' => $property->id,
                'name' => 'Riverside Residency Tower A (prototype)',
            ],
            [
                // Deliberately null: no invented coordinates.
                'latitude' => null,
                'longitude' => null,
            ],
        );

        $floorBlueprint = [
            [0, 'Ground floor'],
            [1, 'First floor'],
            [2, 'Second floor'],
            [3, 'Third floor'],
            [4, 'Fourth floor'],
            [5, 'Fifth floor'],
            [6, 'Sixth floor'],
        ];

        foreach ($floorBlueprint as [$number, $name]) {
            $floor = Floor::query()->updateOrCreate(
                [
                    'building_id' => $building->id,
                    'number' => $number,
                ],
                ['name' => $name],
            );

            $units = $number === 0
                ? [
                    ['G-1', 82.5, 0],
                    ['G-2', 74.0, 0],
                ]
                : [
                    // Floor number 1 maps to letter A (chr(64 + number)).
                    [strtoupper(chr(64 + $number)).'-1', 118.4, 3],
                    [strtoupper(chr(64 + $number)).'-2', 96.2, 2],
                ];

            foreach ($units as [$label, $area, $bedrooms]) {
                Unit::query()->updateOrCreate(
                    [
                        'floor_id' => $floor->id,
                        'label' => $label,
                    ],
                    [
                        'area_sq_m' => $area,
                        'bedrooms' => $bedrooms,
                        'status' => 'prototype',
                    ],
                );
            }
        }

        $this->command?->info('Phase2PrototypeSeeder: seeded the labeled prototype property chain.');
    }
}
