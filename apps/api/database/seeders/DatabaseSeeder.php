<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            CitySeeder::class,
            WorldConfigSeeder::class,
            FeniPoiSeeder::class,
            Phase2PrototypeSeeder::class,
            DevAdminSeeder::class,
        ]);
    }
}
