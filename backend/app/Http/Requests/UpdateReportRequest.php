<?php

namespace App\Http\Requests;

use App\Models\Report;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateReportRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Normalize multipart/form-data boolean strings before validation.
     */
    protected function prepareForValidation(): void
    {
        if ($this->has('remove_photo') && is_string($this->input('remove_photo'))) {
            $parsed = filter_var($this->input('remove_photo'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($parsed !== null) {
                $this->merge(['remove_photo' => $parsed]);
            }
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $isAdmin = $this->user()?->isAdmin() ?? false;
        $refillPointExists = Rule::exists('refill_points', 'id');

        if (! $isAdmin) {
            $refillPointExists = $refillPointExists
                ->where('is_active', true)
                ->where('is_verified', true);
        }

        return [
            'refill_point_id' => ['sometimes', 'required', 'integer', $refillPointExists],
            'report_type' => ['required', 'string', Rule::in(Report::TYPES)],
            'description' => ['required', 'string', 'max:5000'],
            'photo' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_photo' => ['sometimes', 'boolean'],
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
            'refill_point_id.required' => 'Lokasi wajib dipilih',
            'refill_point_id.integer' => 'Lokasi tidak valid',
            'refill_point_id.exists' => 'Lokasi yang dilaporkan tidak ditemukan',
            'report_type.required' => 'Jenis laporan wajib dipilih',
            'report_type.in' => 'Jenis laporan tidak valid',
            'description.required' => 'Deskripsi laporan wajib diisi',
            'description.string' => 'Deskripsi laporan harus berupa teks',
            'description.max' => 'Deskripsi laporan maksimal 5000 karakter',
            'photo.file' => 'Foto pendukung harus berupa file unggahan yang valid',
            'photo.image' => 'Foto pendukung harus berupa file gambar yang valid',
            'photo.mimes' => 'Format foto harus jpg, jpeg, png, atau webp',
            'photo.max' => 'Ukuran foto maksimal 2 MB',
        ];
    }
}
