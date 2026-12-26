<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ListRefillPointsRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalize boolean query strings ("true"/"false"/"1"/"0") prior to validation.
     */
    protected function prepareForValidation(): void
    {
        $normalized = [];

        foreach (['is_active', 'is_verified'] as $field) {
            if ($this->has($field) && $this->input($field) !== '' && $this->input($field) !== null) {
                $value = $this->input($field);

                if (is_string($value)) {
                    $lower = strtolower($value);
                    if ($lower === 'true' || $lower === '1') {
                        $normalized[$field] = true;
                    } elseif ($lower === 'false' || $lower === '0') {
                        $normalized[$field] = false;
                    }
                }
            }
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
        return [
            'search' => ['nullable', 'string', 'max:150'],
            'category_id' => ['nullable', 'integer', 'min:1', 'exists:categories,id'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'is_active' => ['nullable', 'boolean'],
            'is_verified' => ['nullable', 'boolean'],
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
            'category_id.integer' => 'Parameter category_id harus berupa bilangan bulat',
            'category_id.min' => 'Parameter category_id tidak valid',
            'category_id.exists' => 'Kategori tidak ditemukan',
            'page.integer' => 'Parameter page harus berupa bilangan bulat',
            'page.min' => 'Parameter page minimal bernilai 1',
            'per_page.integer' => 'Parameter per_page harus berupa bilangan bulat',
            'per_page.min' => 'Parameter per_page minimal bernilai 1',
            'per_page.max' => 'Parameter per_page maksimal bernilai 100',
            'is_active.boolean' => 'Parameter is_active harus bernilai boolean (true/false atau 1/0)',
            'is_verified.boolean' => 'Parameter is_verified harus bernilai boolean (true/false atau 1/0)',
        ];
    }
}
