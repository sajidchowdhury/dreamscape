<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthApiTest extends TestCase
{
    public function test_health_endpoint_reports_ok(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('service', 'dreamscape-api')
            ->assertJsonPath('version', 'v1');
    }

    public function test_web_root_reports_service_identity(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertJsonPath('name', 'Dreamscape API')
            ->assertJsonPath('status', 'ok');
    }
}
