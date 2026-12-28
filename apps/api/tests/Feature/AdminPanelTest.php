<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/admin')->assertRedirect();
    }

    public function test_non_admin_user_cannot_access_panel(): void
    {
        $user = User::factory()->create(['is_admin' => false]);

        $this->actingAs($user)->get('/admin')->assertForbidden();
    }

    public function test_admin_user_can_access_panel(): void
    {
        $admin = User::factory()->admin()->create();

        // Filament 4: the panel root (/admin) is a redirect controller that
        // sends authorized users to their home URL — follow it to the dashboard.
        $this->actingAs($admin)
            ->followingRedirects()
            ->get('/admin')
            ->assertOk();
    }
}
