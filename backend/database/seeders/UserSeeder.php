<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Seed development and testing accounts (admin and standard users).
     *
     * IMPORTANT: These credentials are for local development and testing ONLY.
     * Never use these accounts or passwords in production environments.
     */
    public function run(): void
    {
        $accounts = [
            [
                'name' => 'Admin RefillMap',
                'email' => 'admin@refillmap.local',
                'password' => 'Admin123!',
                'role' => User::ROLE_ADMIN,
            ],
            [
                'name' => 'Naufal Pratama',
                'email' => 'naufal@refillmap.local',
                'password' => 'Password123!',
                'role' => User::ROLE_USER,
            ],
            [
                'name' => 'Syahrial Ramadhan',
                'email' => 'syahrial@refillmap.local',
                'password' => 'Password123!',
                'role' => User::ROLE_USER,
            ],
            [
                'name' => 'Farid Hidayat',
                'email' => 'farid@refillmap.local',
                'password' => 'Password123!',
                'role' => User::ROLE_USER,
            ],
        ];

        foreach ($accounts as $account) {
            $user = User::query()->firstOrNew(['email' => $account['email']]);
            $user->name = $account['name'];

            if (! $user->exists) {
                $user->password = Hash::make($account['password']);
                $user->email_verified_at = now();
            }

            // Explicitly assign role because "role" is protected from mass assignment.
            $user->role = $account['role'];
            $user->save();
        }
    }
}
