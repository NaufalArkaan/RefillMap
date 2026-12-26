<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\RefillPoint;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserAndDashboardApiTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminWithToken(): array
    {
        $admin = User::factory()->admin()->create([
            'name' => 'Admin Utama',
            'email' => 'admin@refillmap.local',
        ]);
        $token = $admin->createToken('test-admin-token')->plainTextToken;

        return [$admin, $token];
    }

    private function createUserWithToken(): array
    {
        $user = User::factory()->create([
            'name' => 'Pengguna Biasa',
            'email' => 'user@refillmap.local',
        ]);
        $token = $user->createToken('test-user-token')->plainTextToken;

        return [$user, $token];
    }

    public function test_users_and_dashboard_stats_endpoints_block_guests_and_non_admin_users(): void
    {
        $this->getJson('/api/users')->assertUnauthorized();
        $this->getJson('/api/dashboard/stats')->assertUnauthorized();

        [, $userToken] = $this->createUserWithToken();

        $this->withToken($userToken)
            ->getJson('/api/users')
            ->assertForbidden()
            ->assertJsonPath('success', false);

        $this->withToken($userToken)
            ->getJson('/api/dashboard/stats')
            ->assertForbidden()
            ->assertJsonPath('success', false);
    }

    public function test_admin_can_list_and_search_users_with_pagination_without_sensitive_fields(): void
    {
        [, $adminToken] = $this->createAdminWithToken();
        $userNaufal = User::factory()->create([
            'name' => 'Naufal Pratama',
            'email' => 'naufal@refillmap.local',
        ]);
        User::factory()->create([
            'name' => 'Syahrial Ramadhan',
            'email' => 'syahrial@refillmap.local',
        ]);

        $category = Category::factory()->create();
        $point = RefillPoint::factory()->for($category)->verified()->create();
        Report::factory()->count(2)->for($userNaufal)->for($point)->create();

        $response = $this->withToken($adminToken)
            ->getJson('/api/users?per_page=2&page=1');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonCount(2, 'data');

        $searchResponse = $this->withToken($adminToken)
            ->getJson('/api/users?search=naufal');

        $searchResponse->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $userNaufal->id)
            ->assertJsonPath('data.0.reports_count', 2)
            ->assertJsonMissingPath('data.0.password')
            ->assertJsonMissingPath('data.0.remember_token');
    }

    public function test_admin_dashboard_statistics_reflect_actual_database_counts(): void
    {
        [, $adminToken] = $this->createAdminWithToken();
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $categories = Category::factory()->count(3)->create();
        $point1 = RefillPoint::factory()->for($categories[0])->verified()->create();
        $point2 = RefillPoint::factory()->for($categories[1])->unverified()->create();

        Report::factory()->count(2)->for($userA)->for($point1)->status(Report::STATUS_PENDING)->create();
        Report::factory()->for($userB)->for($point1)->status(Report::STATUS_IN_PROGRESS)->create();
        Report::factory()->for($userB)->for($point2)->status(Report::STATUS_RESOLVED)->create();

        $this->withToken($adminToken)
            ->getJson('/api/dashboard/stats')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data', [
                'total_refill_points' => 2,
                'total_categories' => 3,
                'total_users' => 3,
                'total_reports' => 4,
                'pending_reports' => 2,
            ]);
    }
}
