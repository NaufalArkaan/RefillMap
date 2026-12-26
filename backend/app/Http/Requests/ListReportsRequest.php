<?php

namespace App\Http\Requests;

use App\Models\Report;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ListReportsRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'status' => ['nullable', 'string', Rule::in(Report::STATUSES)],
            'report_type' => ['nullable', 'string', Rule::in(Report::TYPES)],
            'refill_point_id' => ['nullable', 'integer', 'exists:refill_points,id'],
            'search' => ['nullable', 'string', 'max:150'],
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
            'status.in' => 'Filter status laporan tidak valid',
            'report_type.in' => 'Filter jenis laporan tidak valid',
            'refill_point_id.integer' => 'Filter lokasi tidak valid',
            'refill_point_id.exists' => 'Lokasi yang dipilih tidak ditemukan',
            'search.max' => 'Kata kunci pencarian maksimal 150 karakter',
            'page.integer' => 'Parameter halaman harus berupa angka bulat',
            'page.min' => 'Parameter halaman minimal 1',
            'per_page.integer' => 'Parameter per_page harus berupa angka bulat',
            'per_page.min' => 'Parameter per_page minimal 1',
            'per_page.max' => 'Parameter per_page maksimal 100',
        ];
    }
}
