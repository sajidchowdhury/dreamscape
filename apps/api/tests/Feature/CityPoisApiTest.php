<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CityPoisApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // RefreshDatabase only migrates (and would seed) for the alphabetically
        // first test class — its static state skips migrate:fresh afterwards.
        // Seed explicitly and loudly so data-dependent tests are order-independent.
        $this->artisan('db:seed', ['--class' => DatabaseSeeder::class])->assertSuccessful();
    }

    public function test_feni_pois_are_seeded_from_the_real_osm_snapshot(): void
    {
        $response = $this->getJson('/api/v1/cities/feni/pois');

        $response->assertOk();

        $data = $response->json('data');

        // Pins the committed pipeline snapshot (docs/geo-sources.md): 145
        // extracted, 143 inside the rendered city frame.
        $this->assertCount(143, $data);

        $kinds = collect($data)->pluck('kind')->unique()->values();
        $this->assertTrue($kinds->contains('school'));
        $this->assertTrue($kinds->contains('place_of_worship'));
        $this->assertTrue($kinds->contains('market'));
    }

    public function test_poi_shape_carries_bilingual_names_and_osm_provenance(): void
    {
        $poi = collect($this->getJson('/api/v1/cities/feni/pois')->json('data'))
            ->firstWhere('osm.type', 'node');

        $this->assertNotNull($poi);
        $this->assertArrayHasKey('name', $poi);
        $this->assertArrayHasKey('kind', $poi);
        $this->assertArrayHasKey('coordinates', $poi);
        $this->assertArrayHasKey('display_names', $poi);
        $this->assertArrayHasKey('osm', $poi);
        $this->assertEquals(23.0, round($poi['coordinates']['latitude'], 0), '', 0.5);
        $this->assertEquals(91.4, round($poi['coordinates']['longitude'], 0), '', 0.5);
    }

    public function test_other_cities_have_no_pois(): void
    {
        $this->getJson('/api/v1/cities/dhaka/pois')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_unknown_city_slug_returns_404(): void
    {
        $this->getJson('/api/v1/cities/atlantis/pois')->assertNotFound();
    }
}
