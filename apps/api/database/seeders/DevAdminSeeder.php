<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * LOCAL DEVELOPMENT ONLY. Refuses to run outside APP_ENV=local.
 * Credentials come from the environment — never committed, never hardcoded for production.
 */
class DevAdminSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            $this->command?->info('DevAdminSeeder skipped: not in local environment.');

            return;
        }

        User::query()->firstOrCreate(
            ['email' => env('ADMIN_EMAIL', 'admin@example.test')],
            [
                'name' => 'Local Admin',
                'password' => Hash::make(env('ADMIN_PASSWORD', 'local-dev-only')),
                'is_admin' => true,
            ],
        );
    }
}
