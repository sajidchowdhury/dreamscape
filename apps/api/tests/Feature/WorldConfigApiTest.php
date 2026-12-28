<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorldConfigApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // See CitiesApiTest — static RefreshDatabase state skips migrate:fresh
        // for later classes, so seeding must be explicit here as well.
        $this->artisan('db:seed', ['--class' => DatabaseSeeder::class])->assertSuccessful();
    }

    public function test_world_config_returns_scene_contract(): void
    {
        $this->getJson('/api/v1/world/config')
            ->assertOk()
            ->assertJsonPath('data.version', 1)
            ->assertJsonPath('data.scene.messages.cloud', 'Go down and discover your dream home.')
            ->assertJsonPath('data.scene.messages.airplane', 'Hi dear, missed your country?')
            ->assertJsonPath('data.scene.camera.min_distance', 55)
            ->assertJsonPath('data.scene.camera.max_distance', 150);
    }

    public function test_world_config_lists_data_attribution(): void
    {
        $response = $this->getJson('/api/v1/world/config');

        $attribution = $response->json('data.attribution');

        $this->assertIsArray($attribution);
        $this->assertNotEmpty($attribution);
    }
}
