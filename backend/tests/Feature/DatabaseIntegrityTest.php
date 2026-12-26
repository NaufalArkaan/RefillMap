<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\RefillPoint;
use App\Models\Report;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class DatabaseIntegrityTest extends TestCase
{
    use RefreshDatabase;

    public function test_core_tables_and_sanctum_table_exist(): void
    {
        $this->assertTrue(Schema::hasTable('users'));
        $this->assertTrue(Schema::hasTable('categories'));
        $this->assertTrue(Schema::hasTable('refill_points'));
        $this->assertTrue(Schema::hasTable('reports'));
        $this->assertTrue(Schema::hasTable('personal_access_tokens'));
    }

    public function test_eloquent_relationships_work_according_to_erd(): void
    {
        $user = User::factory()->create();
        $category = Category::factory()->create();
        $point = RefillPoint::factory()->for($category)->create();
        $report = Report::factory()->for($user)->for($point)->create();

        $this->assertTrue($category->refillPoints->contains($point));
        $this->assertEquals($category->id, $point->category->id);
        $this->assertTrue($user->reports->contains($report));
        $this->assertEquals($user->id, $report->user->id);
        $this->assertTrue($point->reports->contains($report));
        $this->assertEquals($point->id, $report->refillPoint->id);
    }

    public function test_foreign_key_restrict_constraints_prevent_orphan_records(): void
    {
        $user = User::factory()->create();
        $category = Category::factory()->create();
        $point = RefillPoint::factory()->for($category)->create();
        Report::factory()->for($user)->for($point)->create();

        try {
            $category->delete();
            $this->fail('Expected QueryException when deleting category still referenced by refill_points.');
        } catch (QueryException $e) {
            $this->assertSame('23000', (string) $e->getCode());
        }

        try {
            $point->delete();
            $this->fail('Expected QueryException when deleting refill point still referenced by reports.');
        } catch (QueryException $e) {
            $this->assertSame('23000', (string) $e->getCode());
        }

        try {
            $user->delete();
            $this->fail('Expected QueryException when deleting user still referenced by reports.');
        } catch (QueryException $e) {
            $this->assertSame('23000', (string) $e->getCode());
        }
    }

    public function test_user_role_cannot_be_mass_assigned_to_admin(): void
    {
        $user = User::query()->create([
            'name' => 'Regular User',
            'email' => 'massassign@example.com',
            'password' => 'Password123!',
            'role' => User::ROLE_ADMIN,
        ]);

        $user->refresh();

        $this->assertSame(User::ROLE_USER, $user->role);
        $this->assertFalse($user->isAdmin());
        $this->assertTrue($user->isUser());
        $this->assertNotSame('Password123!', $user->getRawOriginal('password'));
        $this->assertTrue(Hash::check('Password123!', $user->getRawOriginal('password')));
    }

    public function test_database_seeder_populates_valid_data_and_is_idempotent(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseCount('users', 4);
        $this->assertDatabaseCount('categories', 4);
        $this->assertDatabaseCount('refill_points', 12);
        $this->assertDatabaseCount('reports', 5);

        $admin = User::query()->where('email', 'admin@refillmap.local')->first();
        $this->assertNotNull($admin);
        $this->assertTrue($admin->isAdmin());
        $this->assertTrue(Hash::check('Admin123!', $admin->getRawOriginal('password')));

        $this->assertSame(10, RefillPoint::query()->publiclyVisible()->count());
        $this->assertSame(1, RefillPoint::query()->where('is_verified', false)->count());
        $this->assertSame(1, RefillPoint::query()->where('is_active', false)->count());
    }
}
