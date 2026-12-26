<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\RefillPoint;
use Illuminate\Database\Seeder;

class RefillPointSeeder extends Seeder
{
    /**
     * Seed realistic demo refill point locations for development and testing.
     *
     * NOTICE: All seeded locations are marked as demo/testing data and must not
     * be treated as field-verified real-world water refill installations.
     */
    public function run(): void
    {
        $categoryIds = Category::query()->pluck('id', 'slug');

        $points = [
            [
                'category_slug' => 'public-water-refill',
                'name' => 'Refill Station Alun-Alun Malang',
                'slug' => 'refill-station-alun-alun-malang',
                'description' => '[Data Demo Pengujian] Dispenser air minum siap minum di area barat Alun-Alun Kota Malang.',
                'address' => 'Jl. Merdeka Selatan, Kiduldalem, Kec. Klojen, Kota Malang, Jawa Timur',
                'latitude' => -7.9826145,
                'longitude' => 112.6308112,
                'operating_hours' => '06:00 - 21:00',
                'facilities' => ['Free Drinking Water', 'Bottle Refill', 'Public Access', 'Wheelchair Accessible'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'public-water-refill',
                'name' => 'Refill Station Taman Slamet',
                'slug' => 'refill-station-taman-slamet',
                'description' => '[Data Demo Pengujian] Titik isi ulang air minum umum dekat jalur jogging Taman Slamet.',
                'address' => 'Jl. Taman Slamet No. 8, Gading Kasri, Kec. Klojen, Kota Malang, Jawa Timur',
                'latitude' => -7.9756210,
                'longitude' => 112.6224500,
                'operating_hours' => '05:30 - 20:00',
                'facilities' => ['Free Drinking Water', 'Bottle Refill', 'Public Access'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'public-water-refill',
                'name' => 'Refill Station Taman Merjosari',
                'slug' => 'refill-station-taman-merjosari',
                'description' => '[Data Demo Pengujian] Fasilitas isi ulang air minum terbuka bagi pengunjung taman kota.',
                'address' => 'Jl. Joyo Agung, Merjosari, Kec. Lowokwaru, Kota Malang, Jawa Timur',
                'latitude' => -7.9438120,
                'longitude' => 112.5993410,
                'operating_hours' => '06:00 - 18:00',
                'facilities' => ['Free Drinking Water', 'Bottle Refill', 'Shaded Area'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'campus-refill',
                'name' => 'Refill Station Perpustakaan Pusat UB',
                'slug' => 'refill-station-perpustakaan-pusat-ub',
                'description' => '[Data Demo Pengujian] Mesin isi ulang air minum terfiltrasi di lobi lantai 1 perpustakaan kampus.',
                'address' => 'Jl. Veteran, Ketawanggede, Kec. Lowokwaru, Kota Malang, Jawa Timur',
                'latitude' => -7.9522410,
                'longitude' => 112.6137820,
                'operating_hours' => '07:30 - 20:00',
                'facilities' => ['Free Drinking Water', 'Cold & Normal Water', 'Bottle Refill', 'UV Filtration'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'campus-refill',
                'name' => 'Refill Station Gedung Kuliah Bersama UM',
                'slug' => 'refill-station-gedung-kuliah-bersama-um',
                'description' => '[Data Demo Pengujian] Stasiun isi ulang air minum untuk civitas akademika dan pengunjung kampus.',
                'address' => 'Jl. Semarang No. 5, Sumbersari, Kec. Lowokwaru, Kota Malang, Jawa Timur',
                'latitude' => -7.9612850,
                'longitude' => 112.6174920,
                'operating_hours' => '07:00 - 19:00',
                'facilities' => ['Free Drinking Water', 'Bottle Refill', 'Hot & Cold Water'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'campus-refill',
                'name' => 'Refill Station Student Center Polinema',
                'slug' => 'refill-station-student-center-polinema',
                'description' => '[Data Demo Pengujian] Dispenser air minum ramah lingkungan di area Student Center.',
                'address' => 'Jl. Soekarno Hatta No. 9, Jatimulyo, Kec. Lowokwaru, Kota Malang, Jawa Timur',
                'latitude' => -7.9467130,
                'longitude' => 112.6156680,
                'operating_hours' => '07:00 - 18:00',
                'facilities' => ['Free Drinking Water', 'Bottle Refill', 'UV Filtration'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'commercial-refill',
                'name' => 'Refill Corner Stasiun Malang Kota Baru',
                'slug' => 'refill-corner-stasiun-malang-kota-baru',
                'description' => '[Data Demo Pengujian] Area isi ulang air minum di ruang tunggu penumpang stasiun kereta api.',
                'address' => 'Jl. Trunojoyo No. 10, Kiduldalem, Kec. Klojen, Kota Malang, Jawa Timur',
                'latitude' => -7.9775420,
                'longitude' => 112.6369910,
                'operating_hours' => '24 Jam',
                'facilities' => ['Bottle Refill', 'Cold & Normal Water', 'Public Access', 'Security Monitored'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'commercial-refill',
                'name' => 'Eco Refill Point Malang Town Square',
                'slug' => 'eco-refill-point-malang-town-square',
                'description' => '[Data Demo Pengujian] Kios isi ulang air minum berbayar ringan di lantai dasar dekat food court.',
                'address' => 'Jl. Veteran No. 2, Penanggungan, Kec. Klojen, Kota Malang, Jawa Timur',
                'latitude' => -7.9569210,
                'longitude' => 112.6186340,
                'operating_hours' => '10:00 - 22:00',
                'facilities' => ['Bottle Refill', 'Paid Refill', 'Cold Water', 'Indoor AC'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'community-refill',
                'name' => 'Pos Isi Ulang Komunitas Kampung Kayutangan',
                'slug' => 'pos-isi-ulang-komunitas-kampung-kayutangan',
                'description' => '[Data Demo Pengujian] Titik isi ulang air minum yang dikelola warga Kampung Heritage Kayutangan.',
                'address' => 'Jl. Jenderal Basuki Rahmat Gang 6, Kauman, Kec. Klojen, Kota Malang, Jawa Timur',
                'latitude' => -7.9813450,
                'longitude' => 112.6301120,
                'operating_hours' => '08:00 - 20:00',
                'facilities' => ['Free Drinking Water', 'Bottle Refill', 'Community Managed'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'community-refill',
                'name' => 'Refill Point Masjid Agung Jami Malang',
                'slug' => 'refill-point-masjid-agung-jami-malang',
                'description' => '[Data Demo Pengujian] Dispenser air minum siap isi ulang bagi jamaah dan pejalan kaki.',
                'address' => 'Jl. Merdeka Barat No. 3, Kauman, Kec. Klojen, Kota Malang, Jawa Timur',
                'latitude' => -7.9825100,
                'longitude' => 112.6295600,
                'operating_hours' => '04:00 - 22:00',
                'facilities' => ['Free Drinking Water', 'Bottle Refill', 'Public Access'],
                'image' => null,
                'is_active' => true,
                'is_verified' => true,
            ],
            [
                'category_slug' => 'commercial-refill',
                'name' => 'Refill Point Terminal Arjosari (Menunggu Verifikasi)',
                'slug' => 'refill-point-terminal-arjosari-demo',
                'description' => '[Data Demo Pengujian] Lokasi baru yang masih menunggu verifikasi admin sebelum tampil publik.',
                'address' => 'Jl. Raden Intan No. 1, Arjosari, Kec. Blimbing, Kota Malang, Jawa Timur',
                'latitude' => -7.9341250,
                'longitude' => 112.6584120,
                'operating_hours' => '05:00 - 23:00',
                'facilities' => ['Bottle Refill', 'Public Access'],
                'image' => null,
                'is_active' => true,
                'is_verified' => false,
            ],
            [
                'category_slug' => 'public-water-refill',
                'name' => 'Refill Station Taman Kunang-Kunang (Nonaktif)',
                'slug' => 'refill-station-taman-kunang-kunang-demo',
                'description' => '[Data Demo Pengujian] Titik isi ulang sementara nonaktif untuk pemeliharaan filter.',
                'address' => 'Jl. Jakarta, Penanggungan, Kec. Klojen, Kota Malang, Jawa Timur',
                'latitude' => -7.9679120,
                'longitude' => 112.6213540,
                'operating_hours' => '06:00 - 18:00',
                'facilities' => ['Free Drinking Water', 'Bottle Refill'],
                'image' => null,
                'is_active' => false,
                'is_verified' => true,
            ],
        ];

        foreach ($points as $point) {
            $categoryId = $categoryIds[$point['category_slug']] ?? null;
            if (! $categoryId) {
                continue;
            }

            RefillPoint::query()->updateOrCreate(
                ['slug' => $point['slug']],
                [
                    'category_id' => $categoryId,
                    'name' => $point['name'],
                    'description' => $point['description'],
                    'address' => $point['address'],
                    'latitude' => $point['latitude'],
                    'longitude' => $point['longitude'],
                    'operating_hours' => $point['operating_hours'],
                    'facilities' => $point['facilities'],
                    'image' => $point['image'],
                    'is_active' => $point['is_active'],
                    'is_verified' => $point['is_verified'],
                ]
            );
        }
    }
}
