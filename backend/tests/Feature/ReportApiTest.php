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

class ReportApiTest extends TestCase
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

    private function createVerifiedPoint(): RefillPoint
    {
        $category = Category::factory()->create();

        return RefillPoint::factory()->for($category)->verified()->create();
    }

    public function test_report_endpoints_reject_unauthenticated_requests(): void
    {
        $point = $this->createVerifiedPoint();
        $report = Report::factory()->for($point)->create();

        $this->getJson('/api/reports')->assertUnauthorized();
        $this->getJson("/api/reports/{$report->id}")->assertUnauthorized();
        $this->postJson('/api/reports', [])->assertUnauthorized();
        $this->putJson("/api/reports/{$report->id}", [])->assertUnauthorized();
        $this->deleteJson("/api/reports/{$report->id}")->assertUnauthorized();
        $this->patchJson("/api/reports/{$report->id}/status", [])->assertUnauthorized();
    }

    public function test_user_can_create_report_and_status_is_always_forced_to_pending(): void
    {
        [$user, $token] = $this->createUserWithToken();
        $point = $this->createVerifiedPoint();

        $response = $this->withToken($token)->postJson('/api/reports', [
            'refill_point_id' => $point->id,
            'report_type' => Report::TYPE_DAMAGED_FACILITY,
            'description' => 'Keran utama bocor sehingga air menetes terus.',
            'status' => Report::STATUS_RESOLVED,
            'admin_note' => 'Manipulasi catatan',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user_id', $user->id)
            ->assertJsonPath('data.refill_point_id', $point->id)
            ->assertJsonPath('data.report_type', Report::TYPE_DAMAGED_FACILITY)
            ->assertJsonPath('data.status', Report::STATUS_PENDING)
            ->assertJsonPath('data.admin_note', null)
            ->assertJsonPath('data.refill_point.id', $point->id)
            ->assertJsonPath('data.user.id', $user->id);
    }

    public function test_user_only_sees_own_reports_and_cannot_access_modify_or_delete_others_reports(): void
    {
        [$userA, $tokenA] = $this->createUserWithToken();
        [$userB] = $this->createUserWithToken();
        $point = $this->createVerifiedPoint();

        $ownReport = Report::factory()->for($userA)->for($point)->status(Report::STATUS_PENDING)->create();
        $otherReport = Report::factory()->for($userB)->for($point)->status(Report::STATUS_PENDING)->create();

        $listResponse = $this->withToken($tokenA)->getJson('/api/reports');
        $listResponse->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownReport->id);

        $this->withToken($tokenA)
            ->getJson("/api/reports/{$otherReport->id}")
            ->assertForbidden()
            ->assertJsonPath('success', false);

        $this->withToken($tokenA)
            ->putJson("/api/reports/{$otherReport->id}", [
                'report_type' => Report::TYPE_OTHER,
                'description' => 'Mencoba mengubah laporan milik orang lain.',
            ])
            ->assertForbidden()
            ->assertJsonPath('success', false);

        $this->withToken($tokenA)
            ->deleteJson("/api/reports/{$otherReport->id}")
            ->assertForbidden()
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('reports', ['id' => $otherReport->id]);
    }

    public function test_user_can_update_and_delete_own_pending_report_but_not_non_pending_reports(): void
    {
        [$user, $token] = $this->createUserWithToken();
        $point = $this->createVerifiedPoint();

        $pendingReport = Report::factory()->for($user)->for($point)->status(Report::STATUS_PENDING)->create([
            'report_type' => Report::TYPE_OTHER,
            'description' => 'Deskripsi awal laporan.',
        ]);

        $this->withToken($token)
            ->putJson("/api/reports/{$pendingReport->id}", [
                'report_type' => Report::TYPE_UNAVAILABLE_WATER,
                'description' => 'Deskripsi diperbarui karena air habis total.',
                'status' => Report::STATUS_RESOLVED,
            ])
            ->assertOk()
            ->assertJsonPath('data.report_type', Report::TYPE_UNAVAILABLE_WATER)
            ->assertJsonPath('data.description', 'Deskripsi diperbarui karena air habis total.')
            ->assertJsonPath('data.status', Report::STATUS_PENDING);

        $inProgressReport = Report::factory()->for($user)->for($point)->status(Report::STATUS_IN_PROGRESS)->create([
            'description' => 'Laporan sudah ditinjau admin.',
        ]);

        $this->withToken($token)
            ->putJson("/api/reports/{$inProgressReport->id}", [
                'report_type' => Report::TYPE_OTHER,
                'description' => 'Mencoba ubah setelah diproses.',
            ])
            ->assertForbidden()
            ->assertJsonPath('success', false);

        $this->withToken($token)
            ->deleteJson("/api/reports/{$inProgressReport->id}")
            ->assertForbidden()
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('reports', [
            'id' => $inProgressReport->id,
            'description' => 'Laporan sudah ditinjau admin.',
        ]);

        $this->withToken($token)
            ->deleteJson("/api/reports/{$pendingReport->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('reports', ['id' => $pendingReport->id]);
    }

    public function test_admin_can_list_all_reports_view_details_and_update_status_while_user_cannot(): void
    {
        [, $adminToken] = $this->createAdminWithToken();
        [$userA, $userToken] = $this->createUserWithToken();
        [$userB] = $this->createUserWithToken();
        $point = $this->createVerifiedPoint();

        $reportA = Report::factory()->for($userA)->for($point)->status(Report::STATUS_PENDING)->create();
        $reportB = Report::factory()->for($userB)->for($point)->status(Report::STATUS_RESOLVED)->create();

        $this->withToken($adminToken)
            ->getJson('/api/reports')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->withToken($adminToken)
            ->getJson('/api/reports?status=pending')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $reportA->id);

        $this->withToken($adminToken)
            ->getJson("/api/reports/{$reportB->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $reportB->id);

        app('auth')->forgetGuards();

        $this->withToken($userToken)
            ->patchJson("/api/reports/{$reportA->id}/status", [
                'status' => Report::STATUS_RESOLVED,
            ])
            ->assertForbidden()
            ->assertJsonPath('success', false);

        app('auth')->forgetGuards();

        $this->withToken($adminToken)
            ->patchJson("/api/reports/{$reportA->id}/status", [
                'status' => Report::STATUS_IN_PROGRESS,
                'admin_note' => 'Tim teknis sedang menuju lokasi untuk pengecekan.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', Report::STATUS_IN_PROGRESS)
            ->assertJsonPath('data.admin_note', 'Tim teknis sedang menuju lokasi untuk pengecekan.');

        $this->withToken($adminToken)
            ->patchJson("/api/reports/{$reportA->id}/status", [
                'status' => 'invalid_status',
            ])
            ->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    public function test_valid_photo_upload_replacement_and_cleanup_work_and_invalid_photos_are_rejected(): void
    {
        Storage::fake('public');

        [, $token] = $this->createUserWithToken();
        $point = $this->createVerifiedPoint();

        // Valid image upload (JPG <= 2 MB)
        $firstPhoto = UploadedFile::fake()->image('keran-rusak.jpg', 800, 600)->size(512);

        $createResponse = $this->withToken($token)->post('/api/reports', [
            'refill_point_id' => $point->id,
            'report_type' => Report::TYPE_DAMAGED_FACILITY,
            'description' => 'Foto kondisi keran rusak.',
            'photo' => $firstPhoto,
        ], ['Accept' => 'application/json']);

        $createResponse->assertCreated()
            ->assertJsonPath('success', true);

        $reportId = $createResponse->json('data.id');
        $firstPhotoPath = $createResponse->json('data.photo');
        $this->assertNotNull($firstPhotoPath);
        Storage::disk('public')->assertExists($firstPhotoPath);

        // Replace photo via POST with _method=PUT (matching Next.js FormData client)
        $secondPhoto = UploadedFile::fake()->image('keran-baru.png', 640, 480)->size(400);

        $updateResponse = $this->withToken($token)->post("/api/reports/{$reportId}", [
            '_method' => 'PUT',
            'report_type' => Report::TYPE_DAMAGED_FACILITY,
            'description' => 'Foto diperbarui lebih jelas.',
            'photo' => $secondPhoto,
        ], ['Accept' => 'application/json']);

        $updateResponse->assertOk();
        $secondPhotoPath = $updateResponse->json('data.photo');
        $this->assertNotSame($firstPhotoPath, $secondPhotoPath);
        Storage::disk('public')->assertMissing($firstPhotoPath);
        Storage::disk('public')->assertExists($secondPhotoPath);

        // Delete pending report removes uploaded photo from disk
        $this->withToken($token)
            ->deleteJson("/api/reports/{$reportId}")
            ->assertOk();
        Storage::disk('public')->assertMissing($secondPhotoPath);

        // Invalid MIME type (.pdf) -> 422
        $invalidPdf = UploadedFile::fake()->create('dokumen.pdf', 200, 'application/pdf');
        $this->withToken($token)->post('/api/reports', [
            'refill_point_id' => $point->id,
            'report_type' => Report::TYPE_OTHER,
            'description' => 'Mencoba unggah PDF.',
            'photo' => $invalidPdf,
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['photo']]);

        // Oversized image (> 2048 KB) -> 422
        $oversizedImage = UploadedFile::fake()->image('terlalu-besar.jpg')->size(2500);
        $this->withToken($token)->post('/api/reports', [
            'refill_point_id' => $point->id,
            'report_type' => Report::TYPE_OTHER,
            'description' => 'Mencoba unggah foto lebih dari 2 MB.',
            'photo' => $oversizedImage,
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['photo']]);

        // String path injection in photo field -> 422
        $this->withToken($token)->postJson('/api/reports', [
            'refill_point_id' => $point->id,
            'report_type' => Report::TYPE_OTHER,
            'description' => 'Mencoba injeksi string path.',
            'photo' => 'reports/arbitrary-path.jpg',
        ])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['photo']]);
    }

    public function test_standard_user_cannot_report_hidden_unverified_or_inactive_refill_points(): void
    {
        [, $userToken] = $this->createUserWithToken();
        $category = Category::factory()->create();
        $unverified = RefillPoint::factory()->for($category)->unverified()->create(['name' => 'Rahasia Belum Verifikasi']);
        $inactive = RefillPoint::factory()->for($category)->inactive()->verified()->create(['name' => 'Rahasia Nonaktif']);

        $this->withToken($userToken)->postJson('/api/reports', [
            'refill_point_id' => $unverified->id,
            'report_type' => Report::TYPE_OTHER,
            'description' => 'Mencoba melapor lokasi belum terverifikasi.',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['refill_point_id']);

        $this->withToken($userToken)->postJson('/api/reports', [
            'refill_point_id' => $inactive->id,
            'report_type' => Report::TYPE_OTHER,
            'description' => 'Mencoba melapor lokasi nonaktif.',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['refill_point_id']);
    }

    public function test_user_cannot_modify_resolved_or_rejected_reports_and_gets_clear_403_message(): void
    {
        [$user, $token] = $this->createUserWithToken();
        $point = $this->createVerifiedPoint();

        $resolved = Report::factory()->for($user)->for($point)->status(Report::STATUS_RESOLVED)->create();
        $rejected = Report::factory()->for($user)->for($point)->status(Report::STATUS_REJECTED)->create();

        $this->withToken($token)
            ->putJson("/api/reports/{$resolved->id}", [
                'report_type' => Report::TYPE_OTHER,
                'description' => 'Mencoba mengubah laporan resolved.',
            ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Laporan hanya dapat diubah selama masih berstatus pending');

        $this->withToken($token)
            ->deleteJson("/api/reports/{$rejected->id}")
            ->assertForbidden()
            ->assertJsonPath('message', 'Laporan hanya dapat dihapus selama masih berstatus pending');
    }
}
