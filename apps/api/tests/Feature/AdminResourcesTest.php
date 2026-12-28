<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminResourcesTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_from_resource_pages(): void
    {
        $this->get('/admin/properties')->assertRedirect();
        $this->get('/admin/point-of-interests')->assertRedirect();
    }

    public function test_admin_can_open_all_phase_2_resource_pages(): void
    {
        $admin = \App\Models\User::factory()->admin()->create();

        foreach (['properties', 'buildings', 'floors', 'units', 'point-of-interests'] as $path) {
            $this->actingAs($admin)
                ->get("/admin/{$path}")
                ->assertOk();
        }
    }
}
