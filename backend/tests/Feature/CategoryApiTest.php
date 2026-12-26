<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\RefillPoint;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryApiTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminToken(): string
    {
        return User::factory()->admin()->create()->createToken('admin-token')->plainTextToken;
    }

    private function createUserToken(): string
    {
        return User::factory()->create()->createToken('user-token')->plainTextToken;
    }

    public function test_public_can_list_and_view_categories_with_public_point_counts(): void
    {
        $category = Category::factory()->create([
            'name' => 'Campus Refill Station',
            'slug' => 'campus-refill',
        ]);

        RefillPoint::factory()->for($category)->verified()->create();
        RefillPoint::factory()->for($category)->unverified()->create();

        $this->getJson('/api/categories')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Campus Refill Station')
            ->assertJsonPath('data.0.refill_points_count', 1);

        $this->getJson("/api/categories/{$category->id}")
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $category->id)
            ->assertJsonPath('data.refill_points_count', 1);

        // Admin sees total refill points including unverified ones in count
        $adminToken = $this->createAdminToken();
        $this->withToken($adminToken)
            ->getJson("/api/categories/{$category->id}")
            ->assertOk()
            ->assertJsonPath('data.refill_points_count', 2);

        $this->getJson('/api/categories/999999')
            ->assertNotFound()
            ->assertJsonPath('success', false);
    }

    public function test_admin_can_create_update_and_delete_unused_category(): void
    {
        $adminToken = $this->createAdminToken();

        $create = $this->withToken($adminToken)->postJson('/api/categories', [
            'name' => 'Transit Refill Hub',
            'description' => 'Lokasi isi ulang di terminal dan stasiun',
        ]);

        $create->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Transit Refill Hub')
            ->assertJsonPath('data.slug', 'transit-refill-hub');

        $id = $create->json('data.id');

        // Duplicate name rejected
        $this->withToken($adminToken)
            ->postJson('/api/categories', [
                'name' => 'Transit Refill Hub',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);

        // Update category
        $this->withToken($adminToken)
            ->putJson("/api/categories/{$id}", [
                'name' => 'Public Transit Refill',
                'description' => 'Deskripsi baru',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Public Transit Refill')
            ->assertJsonPath('data.slug', 'public-transit-refill');

        // Delete unused category succeeds
        $this->withToken($adminToken)
            ->deleteJson("/api/categories/{$id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('categories', ['id' => $id]);
    }

    public function test_admin_cannot_delete_category_still_used_by_refill_points(): void
    {
        $adminToken = $this->createAdminToken();
        $category = Category::factory()->create();
        RefillPoint::factory()->for($category)->create();

        $this->withToken($adminToken)
            ->deleteJson("/api/categories/{$category->id}")
            ->assertStatus(409)
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('categories', ['id' => $category->id]);
    }

    public function test_category_management_endpoints_enforce_authentication_and_admin_role(): void
    {
        $category = Category::factory()->create();
        $payload = ['name' => 'Protected Category', 'description' => 'Test'];

        $this->postJson('/api/categories', $payload)->assertUnauthorized();
        $this->putJson("/api/categories/{$category->id}", $payload)->assertUnauthorized();
        $this->deleteJson("/api/categories/{$category->id}")->assertUnauthorized();

        $userToken = $this->createUserToken();
        $this->withToken($userToken)->postJson('/api/categories', $payload)->assertForbidden();
        $this->withToken($userToken)->putJson("/api/categories/{$category->id}", $payload)->assertForbidden();
        $this->withToken($userToken)->deleteJson("/api/categories/{$category->id}")->assertForbidden();
    }
}
