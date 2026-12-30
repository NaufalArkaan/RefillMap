<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    use ApiResponse;

    /**
     * Register a new public user account without issuing an authentication token.
     *
     * Users must explicitly authenticate via POST /api/login after registration.
     * Public registration strictly enforces the 'user' role regardless of request payload.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = DB::transaction(function () use ($validated): User {
            $newUser = new User([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => $validated['password'],
            ]);

            // Explicitly enforce standard user role; never trust role input from clients.
            $newUser->role = User::ROLE_USER;
            $newUser->save();

            return $newUser;
        });

        return $this->successResponse(
            [
                'user' => (new UserResource($user))->resolve(),
            ],
            'Registrasi berhasil. Silakan masuk menggunakan akun Anda.',
            201
        );
    }

    /**
     * Authenticate user credentials and issue a Sanctum Personal Access Token.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::query()
            ->where('email', $validated['email'])
            ->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return $this->errorResponse('Email atau kata sandi salah', 401);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return $this->successResponse(
            [
                'user' => (new UserResource($user))->resolve(),
                'token' => $token,
            ],
            'Login berhasil'
        );
    }

    /**
     * Revoke the currently used Sanctum Personal Access Token.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        $currentToken = $user?->currentAccessToken();

        if ($currentToken instanceof PersonalAccessToken) {
            $currentToken->delete();
        }

        return $this->successResponse(null, 'Logout berhasil');
    }

    /**
     * Return the currently authenticated user's profile.
     */
    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return $this->successResponse(
            (new UserResource($user))->resolve(),
            'Profil pengguna berhasil diambil'
        );
    }

    /**
     * Update the currently authenticated user's profile and optional password.
     *
     * Role is intentionally excluded so callers cannot escalate privileges.
     */
    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();

        $updatedUser = DB::transaction(function () use ($user, $validated): User {
            $payload = [
                'name' => $validated['name'],
                'email' => $validated['email'],
            ];

            if (! empty($validated['password'])) {
                $payload['password'] = $validated['password'];
            }

            $user->update($payload);

            return $user->fresh();
        });

        return $this->successResponse(
            (new UserResource($updatedUser))->resolve(),
            'Profil berhasil diperbarui'
        );
    }
}
