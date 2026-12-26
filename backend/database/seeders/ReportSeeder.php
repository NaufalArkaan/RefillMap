<?php

namespace Database\Seeders;

use App\Models\RefillPoint;
use App\Models\Report;
use App\Models\User;
use Illuminate\Database\Seeder;

class ReportSeeder extends Seeder
{
    /**
     * Seed sample user reports with consistent relations to users and refill points.
     */
    public function run(): void
    {
        $users = User::query()->pluck('id', 'email');
        $points = RefillPoint::query()->pluck('id', 'slug');

        $reports = [
            [
                'user_email' => 'naufal@refillmap.local',
                'point_slug' => 'refill-station-alun-alun-malang',
                'report_type' => Report::TYPE_DAMAGED_FACILITY,
                'description' => '[Data Demo] Keran pengisian botol sisi kiri agak longgar sehingga aliran air sedikit menetes.',
                'status' => Report::STATUS_PENDING,
                'admin_note' => null,
            ],
            [
                'user_email' => 'syahrial@refillmap.local',
                'point_slug' => 'refill-station-taman-slamet',
                'report_type' => Report::TYPE_UNAVAILABLE_WATER,
                'description' => '[Data Demo] Air pada dispenser sempat kosong saat dikunjungi pada sore hari sekitar pukul 17:30.',
                'status' => Report::STATUS_IN_PROGRESS,
                'admin_note' => 'Sedang dikoordinasikan dengan pengelola taman untuk pengecekan tangki air.',
            ],
            [
                'user_email' => 'farid@refillmap.local',
                'point_slug' => 'refill-station-perpustakaan-pusat-ub',
                'report_type' => Report::TYPE_INCORRECT_INFORMATION,
                'description' => '[Data Demo] Jam operasional di hari Sabtu tutup lebih awal pada pukul 15:00.',
                'status' => Report::STATUS_RESOLVED,
                'admin_note' => 'Informasi jam operasional telah diverifikasi dan diperbarui oleh admin.',
            ],
            [
                'user_email' => 'naufal@refillmap.local',
                'point_slug' => 'refill-station-taman-kunang-kunang-demo',
                'report_type' => Report::TYPE_NOT_OPERATING,
                'description' => '[Data Demo] Unit dispenser sedang dimatikan untuk perawatan rutin filter air.',
                'status' => Report::STATUS_RESOLVED,
                'admin_note' => 'Status lokasi diubah menjadi nonaktif sementara hingga perawatan selesai.',
            ],
            [
                'user_email' => 'syahrial@refillmap.local',
                'point_slug' => 'pos-isi-ulang-komunitas-kampung-kayutangan',
                'report_type' => Report::TYPE_OTHER,
                'description' => '[Data Demo] Penanda lokasi di dekat gang kurang terlihat saat malam hari.',
                'status' => Report::STATUS_REJECTED,
                'admin_note' => 'Fasilitas air minum berfungsi normal; pencahayaan jalan berada di luar kewenangan pengelola titik isi ulang.',
            ],
        ];

        foreach ($reports as $report) {
            $userId = $users[$report['user_email']] ?? null;
            $pointId = $points[$report['point_slug']] ?? null;

            if (! $userId || ! $pointId) {
                continue;
            }

            Report::query()->updateOrCreate(
                [
                    'user_id' => $userId,
                    'refill_point_id' => $pointId,
                    'report_type' => $report['report_type'],
                ],
                [
                    'description' => $report['description'],
                    'photo' => null,
                    'status' => $report['status'],
                    'admin_note' => $report['admin_note'],
                ]
            );
        }
    }
}
