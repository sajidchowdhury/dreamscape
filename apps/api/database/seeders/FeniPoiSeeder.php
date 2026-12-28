<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\PointOfInterest;
use Illuminate\Database\Seeder;

/**
 * Real points of interest for Feni, extracted from OpenStreetMap by the
 * build-feni-data.mjs pipeline (see docs/geo-sources.md). Nothing is
 * invented: every POI carries its OSM type/id in meta for traceability.
 */
class FeniPoiSeeder extends Seeder
{
    public function run(): void
    {
        $city = City::query()->where('slug', 'feni')->first();

        if ($city === null) {
            $this->command?->warn('FeniPoiSeeder: city "feni" missing — run CitySeeder first.');

            return;
        }

        $payload = json_decode(
            (string) file_get_contents(database_path('seeders/data/feni-pois.json')),
            true,
            512,
            JSON_THROW_ON_ERROR,
        );

        PointOfInterest::query()->where('city_id', $city->id)->delete();

        $rows = [];
        foreach ($payload['pois'] as $poi) {
            if (! isset($poi['latitude'], $poi['longitude'])) {
                continue;
            }

            $rows[] = [
                'city_id' => $city->id,
                'name' => $poi['name'] ?? ($poi['name_en'] ?? 'Unnamed place'),
                'kind' => $poi['kind'],
                'latitude' => $poi['latitude'],
                'longitude' => $poi['longitude'],
                // Query-builder inserts bypass Eloquent casts, so the JSON
                // column must be encoded explicitly.
                'meta' => json_encode([
                    'osm_type' => $poi['osm_type'] ?? null,
                    'osm_id' => $poi['osm_id'] ?? null,
                    'name_en' => $poi['name_en'] ?? null,
                    'name_bn' => $poi['name_bn'] ?? null,
                    'religion' => $poi['religion'] ?? null,
                ], JSON_UNESCAPED_UNICODE),
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }

        // Delete-first keeps re-seeding idempotent. A plain insert is used on
        // purpose: upsert() would need a unique index on the conflict columns,
        // which the Phase 0 table does not define — SQLite (used by PHPUnit)
        // rejects ON CONFLICT without one.
        if ($rows !== []) {
            PointOfInterest::query()->insert($rows);
        }

        $this->command?->info(sprintf('FeniPoiSeeder: seeded %d real OSM POIs for Feni.', count($rows)));
    }
}
