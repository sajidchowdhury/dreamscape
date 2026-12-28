<?php

namespace Database\Seeders;

use App\Models\WorldConfig;
use Illuminate\Database\Seeder;

class WorldConfigSeeder extends Seeder
{
    public function run(): void
    {
        WorldConfig::query()->updateOrCreate(
            ['key' => 'scene'],
            ['payload' => [
                'version' => 1,
                'camera' => [
                    'min_distance' => 55,
                    'max_distance' => 150,
                    'parallax_strength' => 0.35,
                    'focus_duration_s' => 2.4,
                ],
                'messages' => [
                    'cloud' => 'Go down and discover your dream home.',
                    'airplane' => 'Hi dear, missed your country?',
                ],
                'animation' => [
                    'cloud_message_min_s' => 25,
                    'cloud_message_max_s' => 40,
                    'airplane_min_s' => 45,
                    'airplane_max_s' => 70,
                ],
                'attribution' => [
                    'Natural Earth — public domain (country silhouette, rivers, lakes)',
                    'geoBoundaries — open license (boundary cross-check)',
                ],
            ]],
        );
    }
}
