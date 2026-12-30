<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\Validator;

class UpdateProfileRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Normalize input fields prior to validation.
     */
    protected function prepareForValidation(): void
    {
        $normalized = [];

        if (is_string($this->input('name'))) {
            $normalized['name'] = trim($this->input('name'));
        }

        if (is_string($this->input('email'))) {
            $normalized['email'] = strtolower(trim($this->input('email')));
        }

        if ($this->input('password') === '') {
            $normalized['password'] = null;
        }

        if ($this->input('current_password') === '') {
            $normalized['current_password'] = null;
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var User|null $user */
        $user = $this->user();

        return [
            'name' => ['required', 'string', 'max:100'],
            'email' => [
                'required',
                'string',
                'email',
                'max:150',
                Rule::unique('users', 'email')->ignore($user?->id),
            ],
            'current_password' => ['nullable', 'required_with:password', 'string', 'max:128'],
            'password' => [
                'nullable',
                'string',
                'max:128',
                'confirmed',
                Password::min(8)->letters()->numbers(),
            ],
        ];
    }

    /**
     * Verify current password matches the authenticated user when changing password.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (! $this->filled('password')) {
                return;
            }

            /** @var User|null $user */
            $user = $this->user();
            $currentPassword = (string) $this->input('current_password', '');

            if (! $user || ! Hash::check($currentPassword, $user->password)) {
                $validator->errors()->add('current_password', 'Kata sandi saat ini tidak sesuai');
            }
        });
    }

    /**
     * Custom validation messages.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama wajib diisi',
            'name.string' => 'Nama harus berupa teks',
            'name.max' => 'Nama maksimal 100 karakter',
            'email.required' => 'Email wajib diisi',
            'email.email' => 'Format email tidak valid',
            'email.max' => 'Email maksimal 150 karakter',
            'email.unique' => 'Email sudah digunakan oleh akun lain',
            'current_password.required_with' => 'Kata sandi saat ini wajib diisi untuk mengubah kata sandi',
            'password.max' => 'Kata sandi baru maksimal 128 karakter',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok',
            'password.min' => 'Kata sandi baru minimal 8 karakter',
            'password.letters' => 'Kata sandi baru harus mengandung minimal satu huruf',
            'password.numbers' => 'Kata sandi baru harus mengandung minimal satu angka',
        ];
    }
}
