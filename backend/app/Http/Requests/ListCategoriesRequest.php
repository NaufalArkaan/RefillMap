<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ListCategoriesRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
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
            'search.max' => 'Kata kunci pencarian maksimal 100 karakter',
            'page.integer' => 'Parameter page harus berupa bilangan bulat',
            'page.min' => 'Parameter page minimal bernilai 1',
            'per_page.integer' => 'Parameter per_page harus berupa bilangan bulat',
            'per_page.min' => 'Parameter per_page minimal bernilai 1',
            'per_page.max' => 'Parameter per_page maksimal bernilai 100',
        ];
    }
}
