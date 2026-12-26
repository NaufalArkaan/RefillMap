<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ListUsersRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:150'],
            'role' => ['nullable', 'string', Rule::in(User::ROLES)],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    /**
     * Custom validation messages.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'search.max' => 'Kata kunci pencarian maksimal 150 karakter',
            'role.in' => 'Filter role pengguna tidak valid',
            'page.integer' => 'Parameter halaman harus berupa angka bulat',
            'page.min' => 'Parameter halaman minimal 1',
            'per_page.integer' => 'Parameter per_page harus berupa angka bulat',
            'per_page.min' => 'Parameter per_page minimal 1',
            'per_page.max' => 'Parameter per_page maksimal 100',
        ];
    }
}
