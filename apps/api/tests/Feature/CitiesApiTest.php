<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CitiesApiTest extends TestCase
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

    public function test_cities_index_returns_seeded_cities_in_priority_order(): void
    {
        $response = $this->getJson('/api/v1/cities');

        $response->assertOk();

        $data = $response->json('data');

        $this->assertCount(3, $data);
        $this->assertSame('feni', $data[0]['slug']);
        $this->assertSame('Feni', $data[0]['name']);
        $this->assertSame('ফেনী', $data[0]['name_bn']);
        $this->assertEquals(23.0159, $data[0]['coordinates']['latitude']);
        $this->assertEquals(91.3976, $data[0]['coordinates']['longitude']);
        $this->assertSame('dhaka', $data[1]['slug']);
        $this->assertSame('chattogram', $data[2]['slug']);
    }

    public function test_city_show_returns_single_city(): void
    {
        $this->getJson('/api/v1/cities/dhaka')
            ->assertOk()
            ->assertJsonPath('data.slug', 'dhaka')
            ->assertJsonPath('data.name', 'Dhaka')
            ->assertJsonPath('data.division', 'Dhaka');

        $response = $this->getJson('/api/v1/cities/chattogram');
        $this->assertEquals(22.3569, $response->json('data.coordinates.latitude'));
        $this->assertEquals(91.7832, $response->json('data.coordinates.longitude'));
    }

    public function test_unknown_city_slug_returns_404(): void
    {
        $this->getJson('/api/v1/cities/atlantis')->assertNotFound();
    }
}
