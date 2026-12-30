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

class EndToEndWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_complete_end_to_end_user_and_admin_lifecycle(): void
    {
        Storage::fake('public');

        // Seed baseline category, verified public point, hidden unverified point, and admin account
        $admin = User::factory()->admin()->create([
            'name' => 'Admin E2E',
            'email' => 'admin.e2e@refillmap.local',
            'password' => 'AdminPass123',
        ]);

        $parkCategory = Category::factory()->create([
            'name' => 'Taman Kota',
            'slug' => 'taman-kota',
        ]);
        $campusCategory = Category::factory()->create([
            'name' => 'Kampus',
            'slug' => 'kampus',
        ]);

        $publicPoint = RefillPoint::factory()->for($parkCategory)->verified()->create([
            'name' => 'Refill Station Alun-Alun',
            'address' => 'Jl. Merdeka No. 10, Malang',
        ]);
        $hiddenPoint = RefillPoint::factory()->for($campusCategory)->unverified()->create([
            'name' => 'Refill Station Internal Belum Verifikasi',
        ]);

        // 1. Register new user (strictly NO token issued)
        $registerRes = $this->postJson('/api/register', [
            'name' => 'Pengguna E2E',
            'email' => 'user.e2e@refillmap.local',
            'password' => 'UserPass123',
            'password_confirmation' => 'UserPass123',
            'role' => User::ROLE_ADMIN,
        ]);

        $registerRes->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.role', User::ROLE_USER)
            ->assertJsonMissingPath('data.token');

        // 2. Manual login as newly registered user
        $userLoginRes = $this->postJson('/api/login', [
            'email' => 'user.e2e@refillmap.local',
            'password' => 'UserPass123',
        ]);
        $userLoginRes->assertOk()->assertJsonPath('data.user.role', User::ROLE_USER);
        $userToken = (string) $userLoginRes->json('data.token');
        $userId = (int) $userLoginRes->json('data.user.id');

        // 3 & 4. Search, filter, and open location detail (hidden unverified point must return 404)
        $this->getJson('/api/refill-points?search=Alun-Alun&category_id='.$parkCategory->id)
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $publicPoint->id);

        $this->getJson('/api/refill-points/'.$publicPoint->id)
            ->assertOk()
            ->assertJsonPath('data.name', 'Refill Station Alun-Alun');

        $this->getJson('/api/refill-points/'.$hiddenPoint->id)
            ->assertNotFound();

        // 5. User submits a report with photo evidence
        $photo = UploadedFile::fake()->create('evidence.jpg', 120, 'image/jpeg');
        $createReportRes = $this->withToken($userToken)->post('/api/reports', [
            'refill_point_id' => $publicPoint->id,
            'report_type' => Report::TYPE_DAMAGED_FACILITY,
            'description' => 'Keran sisi kiri bocor saat digunakan pagi ini.',
            'photo' => $photo,
        ], ['Accept' => 'application/json']);

        $createReportRes->assertCreated()
            ->assertJsonPath('data.status', Report::STATUS_PENDING)
            ->assertJsonPath('data.user_id', $userId);

        $reportId = (int) $createReportRes->json('data.id');
        $storedPhoto = (string) $createReportRes->json('data.photo');
        $this->assertNotEmpty($storedPhoto);
        Storage::disk('public')->assertExists($storedPhoto);

        // 6. Verify report appears in user's report list & user can update while pending
        $this->withToken($userToken)
            ->getJson('/api/reports')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $reportId);

        $this->withToken($userToken)
            ->putJson('/api/reports/'.$reportId, [
                'report_type' => Report::TYPE_UNAVAILABLE_WATER,
                'description' => 'Air minum habis total sejak jam 09.00 WIB.',
            ])
            ->assertOk()
            ->assertJsonPath('data.report_type', Report::TYPE_UNAVAILABLE_WATER);

        // 7. Regular user must be blocked (403) from admin endpoints
        $this->withToken($userToken)->getJson('/api/dashboard/stats')->assertForbidden();
        $this->withToken($userToken)->getJson('/api/users')->assertForbidden();
        $this->withToken($userToken)->patchJson('/api/reports/'.$reportId.'/status', [
            'status' => Report::STATUS_RESOLVED,
        ])->assertForbidden();

        // 8. Admin login & verify dashboard stats match database
        $this->flushHeaders();
        app('auth')->forgetGuards();
        $adminLoginRes = $this->postJson('/api/login', [
            'email' => $admin->email,
            'password' => 'AdminPass123',
        ]);
        $adminLoginRes->assertOk()->assertJsonPath('data.user.role', User::ROLE_ADMIN);
        $adminToken = (string) $adminLoginRes->json('data.token');

        app('auth')->forgetGuards();
        $this->withToken($adminToken)
            ->getJson('/api/dashboard/stats')
            ->assertOk()
            ->assertJsonPath('data.total_refill_points', 2)
            ->assertJsonPath('data.total_categories', 2)
            ->assertJsonPath('data.total_users', 2)
            ->assertJsonPath('data.total_reports', 1)
            ->assertJsonPath('data.pending_reports', 1);

        // 9. Admin reviews & updates report status to resolved with admin_note
        $this->withToken($adminToken)
            ->patchJson('/api/reports/'.$reportId.'/status', [
                'status' => Report::STATUS_RESOLVED,
                'admin_note' => 'Tangki air sudah diisi ulang dan keran diperbaiki.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', Report::STATUS_RESOLVED)
            ->assertJsonPath('data.admin_note', 'Tangki air sudah diisi ulang dan keran diperbaiki.');

        // 10. Admin CRUD: create & verify new location + delete protection (409 on linked point/category)
        $newLocRes = $this->withToken($adminToken)->postJson('/api/refill-points', [
            'category_id' => $campusCategory->id,
            'name' => 'Refill Station Perpustakaan Pusat',
            'address' => 'Jl. Veteran No. 5, Malang',
            'latitude' => -7.9522,
            'longitude' => 112.6138,
            'operating_hours' => '08:00 - 17:00',
            'facilities' => ['Free Drinking Water', 'UV Filtration'],
            'is_active' => true,
            'is_verified' => true,
        ]);
        $newLocRes->assertCreated()->assertJsonPath('data.is_verified', true);
        $newLocId = (int) $newLocRes->json('data.id');

        // Linked point with report cannot be deleted (409)
        $this->withToken($adminToken)
            ->deleteJson('/api/refill-points/'.$publicPoint->id)
            ->assertStatus(409);

        // Unlinked point can be deleted cleanly (200)
        $this->withToken($adminToken)
            ->deleteJson('/api/refill-points/'.$newLocId)
            ->assertOk();

        // 11. User sees updated report status & admin_note, and can no longer edit resolved report
        $this->flushHeaders();
        app('auth')->forgetGuards();
        $this->withToken($userToken)
            ->getJson('/api/reports/'.$reportId)
            ->assertOk()
            ->assertJsonPath('data.status', Report::STATUS_RESOLVED)
            ->assertJsonPath('data.admin_note', 'Tangki air sudah diisi ulang dan keran diperbaiki.');

        $this->withToken($userToken)
            ->putJson('/api/reports/'.$reportId, [
                'report_type' => Report::TYPE_OTHER,
                'description' => 'Mencoba ubah setelah selesai.',
            ])
            ->assertForbidden();

        // 12. User updates profile & password
        $this->withToken($userToken)
            ->putJson('/api/user', [
                'name' => 'Pengguna E2E Diperbarui',
                'email' => 'user.e2e@refillmap.local',
                'current_password' => 'UserPass123',
                'password' => 'UserPassBaru456',
                'password_confirmation' => 'UserPassBaru456',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Pengguna E2E Diperbarui');

        // 13 & 14. Logout revokes token; protected endpoints reject revoked token with 401
        $this->withToken($userToken)
            ->postJson('/api/logout')
            ->assertOk();

        $this->flushHeaders();
        app('auth')->forgetGuards();

        $this->withToken($userToken)
            ->getJson('/api/user')
            ->assertUnauthorized();

        $this->withToken($userToken)
            ->getJson('/api/reports')
            ->assertUnauthorized();

        // Verify login works with the updated password
        $this->flushHeaders();
        app('auth')->forgetGuards();
        $this->postJson('/api/login', [
            'email' => 'user.e2e@refillmap.local',
            'password' => 'UserPassBaru456',
        ])->assertOk()->assertJsonPath('data.user.name', 'Pengguna E2E Diperbarui');
    }
}
