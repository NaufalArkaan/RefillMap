<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_user_can_register_with_hashed_password_and_receives_sanctum_token(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Ismail Pratama',
            'email' => 'ISMAIL@Example.com',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.name', 'Ismail Pratama')
            ->assertJsonPath('data.user.email', 'ismail@example.com')
            ->assertJsonPath('data.user.role', User::ROLE_USER)
            ->assertJsonMissingPath('data.user.password')
            ->assertJsonMissingPath('data.user.remember_token');

        $token = $response->json('data.token');
        $this->assertIsString($token);
        $this->assertNotEmpty($token);

        $user = User::query()->where('email', 'ismail@example.com')->firstOrFail();
        $this->assertNotSame('Password123!', $user->getRawOriginal('password'));
        $this->assertTrue(Hash::check('Password123!', $user->password));

        $this->withToken($token)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonPath('data.role', User::ROLE_USER)
            ->assertJsonMissingPath('data.password');
    }

    public function test_public_registration_cannot_escalate_role_to_admin(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Attacker Account',
            'email' => 'attacker@example.com',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
            'role' => 'admin',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.user.role', User::ROLE_USER);

        $this->assertDatabaseHas('users', [
            'email' => 'attacker@example.com',
            'role' => User::ROLE_USER,
        ]);
    }

    public function test_registration_validates_unique_email_password_strength_and_confirmation(): void
    {
        User::factory()->create(['email' => 'existing@example.com']);

        $this->postJson('/api/register', [
            'name' => '',
            'email' => 'existing@example.com',
            'password' => 'weakonly',
            'password_confirmation' => 'mismatch',
        ])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonStructure([
                'success',
                'message',
                'errors' => ['name', 'email', 'password'],
            ]);
    }

    public function test_user_and_admin_can_login_and_invalid_credentials_return_401(): void
    {
        $admin = User::factory()->admin()->create([
            'email' => 'admin@refillmap.local',
            'password' => 'Admin123!',
        ]);

        $loginResponse = $this->postJson('/api/login', [
            'email' => 'admin@refillmap.local',
            'password' => 'Admin123!',
        ]);

        $loginResponse->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.id', $admin->id)
            ->assertJsonPath('data.user.role', User::ROLE_ADMIN)
            ->assertJsonMissingPath('data.user.password');

        $this->assertNotEmpty($loginResponse->json('data.token'));

        $this->postJson('/api/login', [
            'email' => 'admin@refillmap.local',
            'password' => 'WrongPassword123!',
        ])
            ->assertUnauthorized()
            ->assertJsonPath('success', false);

        $this->postJson('/api/login', [
            'email' => 'unknown@refillmap.local',
            'password' => 'Password123!',
        ])
            ->assertUnauthorized()
            ->assertJsonPath('success', false);
    }

    public function test_logout_revokes_only_current_access_token(): void
    {
        $user = User::factory()->create();
        $firstToken = $user->createToken('device-1')->plainTextToken;
        $secondToken = $user->createToken('device-2')->plainTextToken;

        $this->withToken($firstToken)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJsonPath('success', true);

        app('auth')->forgetGuards();

        $this->withToken($firstToken)
            ->getJson('/api/user')
            ->assertUnauthorized()
            ->assertJsonPath('success', false);

        app('auth')->forgetGuards();

        $this->withToken($secondToken)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.id', $user->id);
    }

    public function test_unauthenticated_and_invalid_token_requests_are_rejected_with_401(): void
    {
        $this->getJson('/api/user')
            ->assertUnauthorized()
            ->assertJsonPath('success', false);

        $this->postJson('/api/logout')
            ->assertUnauthorized()
            ->assertJsonPath('success', false);

        $this->withToken('1|invalid-forged-token-value')
            ->getJson('/api/user')
            ->assertUnauthorized()
            ->assertJsonPath('success', false);
    }
}
