<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\RefillPoint;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class RefillPointApiTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminWithToken(): array
    {
        $admin = User::factory()->admin()->create();
        $token = $admin->createToken('test-admin-token')->plainTextToken;

        return [$admin, $token];
    }

    private function createUserWithToken(): array
    {
        $user = User::factory()->create();
        $token = $user->createToken('test-user-token')->plainTextToken;

        return [$user, $token];
    }

    public function test_public_listing_returns_only_active_and_verified_refill_points(): void
    {
        $category = Category::factory()->create(['name' => 'Public Water Refill', 'slug' => 'public-water-refill']);

        $publicPoint = RefillPoint::factory()->for($category)->verified()->create(['name' => 'Lokasi Publik Aktif']);
        RefillPoint::factory()->for($category)->unverified()->create(['name' => 'Lokasi Belum Verifikasi']);
        RefillPoint::factory()->for($category)->inactive()->verified()->create(['name' => 'Lokasi Nonaktif']);

        $response = $this->getJson('/api/refill-points');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.last_page', 1)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $publicPoint->id)
            ->assertJsonPath('data.0.category.id', $category->id)
            ->assertJsonPath('data.0.category.name', 'Public Water Refill');
    }

    public function test_guest_and_standard_user_cannot_bypass_public_visibility_using_admin_filters(): void
    {
        $category = Category::factory()->create();
        RefillPoint::factory()->for($category)->verified()->create();
        RefillPoint::factory()->for($category)->unverified()->create();
        RefillPoint::factory()->for($category)->inactive()->create();

        $guestResponse = $this->getJson('/api/refill-points?is_active=false&is_verified=false');
        $guestResponse->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonCount(1, 'data');

        [, $userToken] = $this->createUserWithToken();
        $userResponse = $this->withToken($userToken)
            ->getJson('/api/refill-points?is_active=0&is_verified=0');

        $userResponse->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_list_all_refill_points_and_filter_by_status(): void
    {
        [, $adminToken] = $this->createAdminWithToken();
        $category = Category::factory()->create();

        RefillPoint::factory()->for($category)->verified()->create(['is_active' => true]);
        $unverified = RefillPoint::factory()->for($category)->unverified()->create(['is_active' => true]);
        $inactive = RefillPoint::factory()->for($category)->inactive()->create(['is_verified' => true]);

        $this->withToken($adminToken)
            ->getJson('/api/refill-points')
            ->assertOk()
            ->assertJsonPath('meta.total', 3);

        $this->withToken($adminToken)
            ->getJson('/api/refill-points?is_verified=false')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $unverified->id);

        $this->withToken($adminToken)
            ->getJson('/api/refill-points?is_active=0')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $inactive->id);
    }

    public function test_public_detail_hides_inactive_or_unverified_locations_while_admin_can_view(): void
    {
        $category = Category::factory()->create();
        $publicPoint = RefillPoint::factory()->for($category)->verified()->create();
        $unverifiedPoint = RefillPoint::factory()->for($category)->unverified()->create();
        $inactivePoint = RefillPoint::factory()->for($category)->inactive()->create();

        $this->getJson("/api/refill-points/{$publicPoint->id}")
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $publicPoint->id);

        $this->getJson("/api/refill-points/{$unverifiedPoint->id}")
            ->assertNotFound()
            ->assertJsonPath('success', false);

        $this->getJson("/api/refill-points/{$inactivePoint->id}")
            ->assertNotFound()
            ->assertJsonPath('success', false);

        $this->getJson('/api/refill-points/999999')
            ->assertNotFound()
            ->assertJsonPath('success', false);

        [, $adminToken] = $this->createAdminWithToken();
        $this->withToken($adminToken)
            ->getJson("/api/refill-points/{$unverifiedPoint->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $unverifiedPoint->id);
    }

    public function test_search_category_filter_and_pagination_work_together(): void
    {
        $campus = Category::factory()->create(['name' => 'Campus Refill', 'slug' => 'campus-refill']);
        $public = Category::factory()->create(['name' => 'Public Refill', 'slug' => 'public-refill']);

        RefillPoint::factory()->for($campus)->verified()->create([
            'name' => 'Station Kampus Utara',
            'address' => 'Jl. Veteran Malang',
        ]);
        RefillPoint::factory()->for($campus)->verified()->create([
            'name' => 'Station Perpustakaan',
            'address' => 'Jl. Kampus Selatan Malang',
        ]);
        RefillPoint::factory()->for($campus)->verified()->create([
            'name' => 'Station Kampus Timur',
            'address' => 'Jl. Soekarno Hatta Malang',
        ]);
        RefillPoint::factory()->for($public)->verified()->create([
            'name' => 'Taman Kampus Umum',
            'address' => 'Jl. Merdeka Malang',
        ]);

        // Search by name & address combined with category_id and pagination
        $pageOne = $this->getJson("/api/refill-points?search=Kampus&category_id={$campus->id}&page=1&per_page=2");
        $pageOne->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonCount(2, 'data');

        $pageTwo = $this->getJson("/api/refill-points?search=Kampus&category_id={$campus->id}&page=2&per_page=2");
        $pageTwo->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonCount(1, 'data');

        // Search matching address only
        $addressMatch = $this->getJson('/api/refill-points?search=Veteran');
        $addressMatch->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Station Kampus Utara');
    }

    public function test_admin_can_create_update_and_delete_refill_point(): void
    {
        [, $adminToken] = $this->createAdminWithToken();
        $category = Category::factory()->create();

        $payload = [
            'category_id' => $category->id,
            'name' => 'Refill Station Taman Kota',
            'description' => 'Tempat isi ulang air minum umum',
            'address' => 'Taman Kota, Malang',
            'latitude' => -7.9797,
            'longitude' => 112.6304,
            'operating_hours' => '08:00 - 17:00',
            'facilities' => ['Free Drinking Water', 'Bottle Refill'],
        ];

        // Create (defaults: is_active = true, is_verified = false)
        $createResponse = $this->withToken($adminToken)->postJson('/api/refill-points', $payload);
        $createResponse->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Refill Station Taman Kota')
            ->assertJsonPath('data.slug', 'refill-station-taman-kota')
            ->assertJsonPath('data.is_active', true)
            ->assertJsonPath('data.is_verified', false)
            ->assertJsonPath('data.category.id', $category->id);

        $createdId = $createResponse->json('data.id');

        // Duplicate name creates unique suffixed slug
        $secondCreate = $this->withToken($adminToken)->postJson('/api/refill-points', $payload);
        $secondCreate->assertCreated()
            ->assertJsonPath('data.slug', 'refill-station-taman-kota-2');

        // Update including verification status
        $updatePayload = [
            'category_id' => $category->id,
            'name' => 'Refill Station Taman Kota Baru',
            'description' => 'Deskripsi diperbarui',
            'address' => 'Jl. Taman Kota No. 1, Malang',
            'latitude' => -7.9801,
            'longitude' => 112.6310,
            'operating_hours' => '07:00 - 19:00',
            'facilities' => ['Free Drinking Water', 'Bottle Refill', 'UV Filtration'],
            'is_active' => true,
            'is_verified' => true,
        ];

        $this->withToken($adminToken)
            ->putJson("/api/refill-points/{$createdId}", $updatePayload)
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Refill Station Taman Kota Baru')
            ->assertJsonPath('data.slug', 'refill-station-taman-kota-baru')
            ->assertJsonPath('data.is_verified', true);

        // Delete succeeds when no reports exist
        $this->withToken($adminToken)
            ->deleteJson("/api/refill-points/{$createdId}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('refill_points', ['id' => $createdId]);
    }

    public function test_admin_cannot_delete_refill_point_that_has_reports(): void
    {
        [, $adminToken] = $this->createAdminWithToken();
        $point = RefillPoint::factory()->create();
        Report::factory()->for($point)->create();

        $this->withToken($adminToken)
            ->deleteJson("/api/refill-points/{$point->id}")
            ->assertStatus(409)
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('refill_points', ['id' => $point->id]);
    }

    public function test_refill_point_validation_rejects_invalid_payloads_and_queries(): void
    {
        [, $adminToken] = $this->createAdminWithToken();
        $category = Category::factory()->create();

        // Empty required payload
        $this->withToken($adminToken)
            ->postJson('/api/refill-points', [])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Validasi gagal')
            ->assertJsonValidationErrors(['category_id', 'name', 'address', 'latitude', 'longitude']);

        // Invalid category_id and out-of-range coordinates
        $this->withToken($adminToken)
            ->postJson('/api/refill-points', [
                'category_id' => 999999,
                'name' => 'Lokasi Salah',
                'address' => 'Alamat Uji',
                'latitude' => 95.1234,
                'longitude' => -185.5,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['category_id', 'latitude', 'longitude']);

        // Invalid query parameters
        $this->getJson('/api/refill-points?page=0&per_page=200&category_id=abc&is_active=maybe')
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors(['page', 'per_page', 'category_id', 'is_active']);

        // Nonexistent ID on update/delete returns 404
        $this->withToken($adminToken)
            ->putJson('/api/refill-points/999999', [
                'category_id' => $category->id,
                'name' => 'Tidak Ada',
                'address' => 'Alamat',
                'latitude' => -7.9,
                'longitude' => 112.6,
            ])
            ->assertNotFound()
            ->assertJsonPath('success', false);

        $this->withToken($adminToken)
            ->deleteJson('/api/refill-points/999999')
            ->assertNotFound()
            ->assertJsonPath('success', false);
    }

    public function test_refill_point_management_endpoints_require_admin_authentication(): void
    {
        $category = Category::factory()->create();
        $point = RefillPoint::factory()->for($category)->create();

        $payload = [
            'category_id' => $category->id,
            'name' => 'Unauthorized Point',
            'address' => 'Jl. Uji',
            'latitude' => -7.95,
            'longitude' => 112.61,
        ];

        // Guest without Accept header still gets 401 JSON (never redirect/HTML)
        $this->post('/api/refill-points', $payload)
            ->assertUnauthorized()
            ->assertJsonPath('success', false);

        $this->putJson("/api/refill-points/{$point->id}", $payload)->assertUnauthorized();
        $this->deleteJson("/api/refill-points/{$point->id}")->assertUnauthorized();

        // Invalid token gets 401
        $this->withToken('invalid-token-value')
            ->postJson('/api/refill-points', $payload)
            ->assertUnauthorized()
            ->assertJsonPath('success', false);

        // Authenticated standard user gets 403 Forbidden
        [, $userToken] = $this->createUserWithToken();
        $this->withToken($userToken)->postJson('/api/refill-points', $payload)
            ->assertForbidden()
            ->assertJsonPath('success', false);

        $this->withToken($userToken)->putJson("/api/refill-points/{$point->id}", $payload)->assertForbidden();
        $this->withToken($userToken)->deleteJson("/api/refill-points/{$point->id}")->assertForbidden();
    }

    public function test_admin_can_upload_replace_remove_image_and_clear_facilities_via_multipart_form_data(): void
    {
        Storage::fake('public');

        [, $adminToken] = $this->createAdminWithToken();
        $category = Category::factory()->create();

        $firstImage = UploadedFile::fake()->image('station-1.jpg', 800, 600)->size(400);

        $createResponse = $this->withToken($adminToken)->post('/api/refill-points', [
            'category_id' => $category->id,
            'name' => 'Station Upload Multipart',
            'description' => 'Deskripsi awal',
            'address' => 'Jl. Multipart No. 1, Malang',
            'latitude' => '-7.9797000',
            'longitude' => '112.6304000',
            'operating_hours' => '08:00 - 17:00',
            'facilities' => ['Free Drinking Water', 'Bottle Refill'],
            'is_active' => 'true',
            'is_verified' => 'false',
            'image' => $firstImage,
        ], ['Accept' => 'application/json']);

        $createResponse->assertCreated()
            ->assertJsonPath('data.is_active', true)
            ->assertJsonPath('data.is_verified', false)
            ->assertJsonCount(2, 'data.facilities');

        $pointId = $createResponse->json('data.id');
        $firstImagePath = $createResponse->json('data.image');
        $this->assertNotNull($firstImagePath);
        Storage::disk('public')->assertExists($firstImagePath);

        // Replace image, toggle booleans via string, clear description/operating_hours/facilities
        $secondImage = UploadedFile::fake()->image('station-2.png', 640, 480)->size(300);

        $updateResponse = $this->withToken($adminToken)->post("/api/refill-points/{$pointId}", [
            '_method' => 'PUT',
            'category_id' => $category->id,
            'name' => 'Station Upload Multipart Updated',
            'description' => '',
            'address' => 'Jl. Multipart No. 2, Malang',
            'latitude' => '-7.9800000',
            'longitude' => '112.6310000',
            'operating_hours' => '',
            'clear_facilities' => '1',
            'is_active' => '1',
            'is_verified' => 'true',
            'image' => $secondImage,
        ], ['Accept' => 'application/json']);

        $updateResponse->assertOk()
            ->assertJsonPath('data.is_verified', true)
            ->assertJsonPath('data.description', null)
            ->assertJsonPath('data.operating_hours', null)
            ->assertJsonPath('data.facilities', []);

        $secondImagePath = $updateResponse->json('data.image');
        $this->assertNotSame($firstImagePath, $secondImagePath);
        Storage::disk('public')->assertMissing($firstImagePath);
        Storage::disk('public')->assertExists($secondImagePath);

        // Remove image explicitly
        $removeImageResponse = $this->withToken($adminToken)->putJson("/api/refill-points/{$pointId}", [
            'category_id' => $category->id,
            'name' => 'Station Upload Multipart Updated',
            'address' => 'Jl. Multipart No. 2, Malang',
            'latitude' => -7.98,
            'longitude' => 112.631,
            'remove_image' => true,
        ]);

        $removeImageResponse->assertOk()
            ->assertJsonPath('data.image', null);
        Storage::disk('public')->assertMissing($secondImagePath);
    }

    public function test_refill_point_rejects_arbitrary_image_path_injection_and_returns_404_before_422(): void
    {
        [, $adminToken] = $this->createAdminWithToken();
        $category = Category::factory()->create();

        // Arbitrary string path in image field is rejected
        $this->withToken($adminToken)->postJson('/api/refill-points', [
            'category_id' => $category->id,
            'name' => 'Station Injeksi Path',
            'address' => 'Jl. Keamanan',
            'latitude' => -7.95,
            'longitude' => 112.61,
            'image' => 'refill-points/../../.env',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['image']);

        // Update on nonexistent ID returns 404 even with empty body
        $this->withToken($adminToken)
            ->putJson('/api/refill-points/999999', [])
            ->assertNotFound()
            ->assertJsonPath('success', false);

        // Non-numeric ID returns 404 JSON
        $this->getJson('/api/refill-points/abc')
            ->assertNotFound()
            ->assertJsonPath('success', false);
    }
}
