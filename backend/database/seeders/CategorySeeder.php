<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * Seed the four core RefillMap categories defined in the ERD specification.
     */
    public function run(): void
    {
        $categories = [
            [
                'name' => 'Public Water Refill',
                'slug' => 'public-water-refill',
                'description' => 'Titik isi ulang air minum gratis di ruang publik seperti taman kota, alun-alun, dan fasilitas umum.',
            ],
            [
                'name' => 'Commercial Refill Station',
                'slug' => 'commercial-refill',
                'description' => 'Stasiun isi ulang air minum komersial di pusat perbelanjaan, stasiun transportasi, kafe ramah botol, dan area bisnis.',
            ],
            [
                'name' => 'Campus Refill Station',
                'slug' => 'campus-refill',
                'description' => 'Titik isi ulang air minum di lingkungan kampus, perpustakaan, gedung perkuliahan, dan fasilitas mahasiswa.',
            ],
            [
                'name' => 'Community Refill Station',
                'slug' => 'community-refill',
                'description' => 'Titik isi ulang air minum yang dikelola komunitas lokal, rumah ibadah, pusat kegiatan warga, dan inisiatif lingkungan.',
            ],
        ];

        foreach ($categories as $category) {
            Category::query()->updateOrCreate(
                ['slug' => $category['slug']],
                [
                    'name' => $category['name'],
                    'description' => $category['description'],
                ]
            );
        }
    }
}
