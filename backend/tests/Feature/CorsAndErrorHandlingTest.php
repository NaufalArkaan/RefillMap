<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CorsAndErrorHandlingTest extends TestCase
{
    use RefreshDatabase;

    public function test_cors_headers_are_applied_for_allowed_frontend_origin(): void
    {
        $preflight = $this->withHeaders([
            'Origin' => 'http://localhost:3000',
            'Access-Control-Request-Method' => 'POST',
            'Access-Control-Request-Headers' => 'Authorization, Content-Type',
        ])->options('/api/refill-points');

        $preflight->assertNoContent();
        $preflight->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');

        $actual = $this->withHeaders([
            'Origin' => 'http://localhost:3000',
        ])->getJson('/api/categories');

        $actual->assertOk();
        $actual->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');
    }

    public function test_cors_does_not_allow_untrusted_origin(): void
    {
        $response = $this->withHeaders([
            'Origin' => 'https://malicious.example.com',
        ])->getJson('/api/categories');

        $response->assertOk();
        $this->assertNull($response->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_unknown_api_endpoint_and_invalid_method_return_json_not_html(): void
    {
        $notFound = $this->get('/api/unknown-endpoint-check');
        $notFound->assertNotFound()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJson([
                'success' => false,
                'message' => 'Data tidak ditemukan',
            ]);

        $methodNotAllowed = $this->patch('/api/categories');
        $methodNotAllowed->assertStatus(405)
            ->assertHeader('Content-Type', 'application/json')
            ->assertHeader('Allow')
            ->assertJson([
                'success' => false,
                'message' => 'Metode HTTP tidak diizinkan',
            ]);
    }
}
