<?php

namespace Tests\Feature;

use App\Models\City;
use App\Models\Property;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PropertiesApiTest extends TestCase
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

    public function test_feni_lists_the_labeled_prototype_property(): void
    {
        $response = $this->getJson('/api/v1/cities/feni/properties');

        $response->assertOk();

        $data = $response->json('data');
        $this->assertCount(1, $data);

        $property = $data[0];
        $this->assertSame('Feni Riverside Residency (prototype)', $property['title']);
        $this->assertSame('prototype', $property['status']);
        $this->assertTrue($property['is_prototype']);
        $this->assertNull($property['buildings']); // summary payload only
    }

    public function test_property_detail_nests_buildings_floors_and_units(): void
    {
        $summary = $this->getJson('/api/v1/cities/feni/properties')->json('data.0');

        $response = $this->getJson("/api/v1/properties/{$summary['id']}");
        $response->assertOk();

        $property = $response->json('data');
        $this->assertSame('feni', $property['city_slug']);
        $this->assertCount(1, $property['buildings']);

        $building = $property['buildings'][0];
        // The prototype building has NO coordinates — real listings only.
        $this->assertNull($building['coordinates']);
        $this->assertCount(7, $building['floors']);

        $ground = collect($building['floors'])->firstWhere('number', 0);
        $this->assertSame('Ground floor', $ground['name']);
        $this->assertCount(2, $ground['units']);
        $this->assertSame('prototype', $ground['units'][0]['status']);
        $this->assertEquals(82.5, $ground['units'][0]['area_sq_m']);

        $first = collect($building['floors'])->firstWhere('number', 1);
        $this->assertSame('A-1', $first['units'][0]['label']);
        $this->assertSame(3, $first['units'][0]['bedrooms']);
    }

    public function test_draft_properties_are_hidden_from_the_api(): void
    {
        $city = City::query()->where('slug', 'feni')->firstOrFail();

        $draft = Property::query()->create([
            'city_id' => $city->id,
            'title' => 'Unreleased draft',
            'status' => 'draft',
        ]);

        $this->getJson('/api/v1/cities/feni/properties')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson("/api/v1/properties/{$draft->id}")->assertNotFound();
    }

    public function test_unknown_city_or_property_returns_404(): void
    {
        $this->getJson('/api/v1/cities/atlantis/properties')->assertNotFound();
        $this->getJson('/api/v1/properties/9999')->assertNotFound();
    }
}
