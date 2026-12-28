<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateRefillPointRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * Normalize multipart/form-data boolean strings and JSON-encoded facilities before validation.
     */
    protected function prepareForValidation(): void
    {
        $normalized = [];

        foreach (['is_active', 'is_verified', 'remove_image', 'clear_facilities'] as $field) {
            if ($this->has($field) && is_string($this->input($field))) {
                $parsed = filter_var($this->input($field), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                if ($parsed !== null) {
                    $normalized[$field] = $parsed;
                }
            }
        }

        if ($this->has('facilities') && is_string($this->input('facilities'))) {
            $trimmed = trim($this->input('facilities'));
            if ($trimmed === '') {
                $normalized['facilities'] = [];
            } else {
                $decoded = json_decode($trimmed, true);
                if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                    $normalized['facilities'] = $decoded;
                }
            }
        } elseif (($normalized['clear_facilities'] ?? $this->boolean('clear_facilities')) === true && ! $this->has('facilities')) {
            $normalized['facilities'] = [];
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
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:5000'],
            'address' => ['required', 'string', 'max:2000'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'operating_hours' => ['nullable', 'string', 'max:150'],
            'facilities' => ['nullable', 'array'],
            'facilities.*' => ['string', 'max:100'],
            'image' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_image' => ['sometimes', 'boolean'],
            'clear_facilities' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'is_verified' => ['sometimes', 'boolean'],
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
            'category_id.required' => 'Kategori wajib dipilih',
            'category_id.integer' => 'Kategori tidak valid',
            'category_id.exists' => 'Kategori yang dipilih tidak ditemukan',
            'name.required' => 'Nama lokasi wajib diisi',
            'name.max' => 'Nama lokasi maksimal 150 karakter',
            'address.required' => 'Alamat lokasi wajib diisi',
            'latitude.required' => 'Latitude wajib diisi',
            'latitude.numeric' => 'Latitude harus berupa angka',
            'latitude.between' => 'Latitude harus berada pada rentang -90 sampai 90',
            'longitude.required' => 'Longitude wajib diisi',
            'longitude.numeric' => 'Longitude harus berupa angka',
            'longitude.between' => 'Longitude harus berada pada rentang -180 sampai 180',
            'operating_hours.max' => 'Jam operasional maksimal 150 karakter',
            'facilities.array' => 'Fasilitas harus berupa daftar (array)',
            'facilities.*.string' => 'Setiap item fasilitas harus berupa teks',
            'facilities.*.max' => 'Setiap item fasilitas maksimal 100 karakter',
            'image.file' => 'File gambar harus berupa file unggahan yang valid',
            'image.image' => 'File gambar harus berupa gambar yang valid',
            'image.mimes' => 'Format gambar harus jpg, jpeg, png, atau webp',
            'image.max' => 'Ukuran gambar maksimal 2 MB',
            'is_active.boolean' => 'Status aktif harus berupa boolean',
            'is_verified.boolean' => 'Status verifikasi harus berupa boolean',
        ];
    }
}
