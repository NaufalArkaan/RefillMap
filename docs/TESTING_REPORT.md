# RefillMap — Integration, Security, UI/UX & Responsive Testing Report

**QA Lead:** Agent 05 — Arkaan (System Integration, Quality Assurance & Deployment Lead)  
**Tanggal Pengujian:** 28 Desember 2026  
**Environment Uji:** Windows 11, PHP `8.3.37`, Laravel `12.78.0`, MySQL `8.0.30` (Laragon), Node.js `v24.21.0`, Next.js `15.3.4` (Production Build), Chromium `153` (Headless via Playwright Core).

---

## 1. Ringkasan Hasil Pengujian Akhir

| Kategori Pengujian | Tool / Metode | Hasil | Status |
|---|---|---|---|
| **Backend Automated Tests (MySQL `refillmap_test`)** | PHPUnit 11 (`php artisan test`) | **42 / 42 passed** (362 assertions) | PASS |
| **Backend Code Formatting** | Laravel Pint (`./vendor/bin/pint --test`) | **0 issues** | PASS |
| **Frontend Unit Tests (`lib/geo.ts`)** | Node Test Runner (`npm test`) | **3 / 3 passed** | PASS |
| **Frontend Type Safety** | TypeScript (`npx tsc --noEmit`) | **0 errors** | PASS |
| **Frontend Lint** | ESLint (`npm run lint`) | **0 errors, 0 warnings** | PASS |
| **Frontend Production Build** | Next.js (`npm run build`) | **18 / 18 routes compiled** (`101–127 kB` First Load JS) | PASS |
| **Live End-to-End API & Security Suite (MySQL `refillmap`)** | HTTP Fetch E2E (`http://127.0.0.1:8000/api`) | **19 / 19 passed** (Scenarios A, B, C, D) | PASS |
| **Live Browser E2E, Console/Network & 6-Viewport Responsive QA** | Chromium Headless (`http://localhost:3000`) | **19 / 19 passed** (0 console/page errors, 0 overflow) | PASS |

---

## 2. Daftar Masalah yang Ditemukan Saat Audit & Perbaikan yang Diterapkan

Setiap temuan dari audit menyeluruh (Phase 1) diperbaiki secara bertahap dan diverifikasi ulang:

### A. Backend (Laravel 12 & MySQL)

| ID | Penyebab Masalah | Dampak | Perbaikan | Verifikasi |
|---|---|---|---|---|
| **BE-H1** | `StoreRefillPointRequest` & `UpdateRefillPointRequest` tidak memiliki `prepareForValidation()` untuk string boolean `"true"`/`"false"` & pengosongan `facilities` pada `multipart/form-data`. | Upload gambar disertai boolean string gagal `422`; menghapus semua fasilitas saat edit + upload gambar diabaikan. | Menambahkan normalisasi boolean, dukungan JSON array `facilities`, serta flag `clear_facilities`. | PHPUnit `RefillPointApiTest` + Live E2E `C4` PASS. |
| **BE-H2** | Field `image` pada `refill-points` menerima string path sembarangan (`['nullable', 'string']`) saat bukan upload file. | Berisiko cross-record file deletion atau Flysystem `PathTraversalDetected` (`500`). | Mengubah validasi `image` menjadi strictly uploaded file (`['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048']`) + flag eksplisit `remove_image`. | PHPUnit `RefillPointApiTest` menolak `refill-points/../../.env` (`422`) PASS. |
| **BE-H3** | `StoreReportRequest` & `UpdateReportRequest` memakai `exists:refill_points,id` tanpa filter visibilitas publik untuk non-admin. | User biasa dapat melapor lokasi nonaktif/belum terverifikasi dan membaca detailnya di respons `201`. | Membatasi `Rule::exists('refill_points', 'id')->where('is_active', true)->where('is_verified', true)` untuk non-admin. | PHPUnit `ReportApiTest` + Live E2E `D4` (`422`) PASS. |
| **BE-M1** | File unggahan disimpan sebelum transaksi DB tanpa rollback cleanup; belum ada opsi hapus foto laporan. | Berpotensi meninggalkan file yatim di `storage/app/public/` jika transaksi DB gagal. | Menambahkan `try/catch` cleanup di `RefillPointController` & `ReportController`, serta dukungan `remove_image` / `remove_photo`. | PHPUnit `Storage::fake('public')` assertions PASS. |
| **BE-M2** | Throttle auth terlalu longgar (`60,1`), endpoint lain tanpa throttle, dan `bootstrap/app.php` tidak meneruskan header `Allow`/`Retry-After` serta pesan `429`/`413` berbahasa Inggris. | Perlindungan brute-force kurang ketat & respons error tidak seragam bahasa Indonesia. | Mengatur `throttle:20,1` pada `/login` & `/register`, `throttle:120,1` pada API lainnya, meneruskan `$e->getHeaders()`, dan melokalisasi pesan `429`/`413`. | PHPUnit `CorsAndErrorHandlingTest` (`405` + header `Allow`) PASS. |
| **BE-M3** | `RefillPointController::update` & `CategoryController::update` memvalidasi payload sebelum cek eksistensi ID (`422` alih-alih `404`); pesan penolakan `pending` tersebar di controller. | Urutan HTTP status code tidak konsisten pada ID tak ditemukan. | Memastikan `findOrFail($id)` dipanggil sebelum FormRequest pada update, dan memindahkan pesan penolakan ke `ReportPolicy::update/delete` (`Response::deny`). | PHPUnit `RefillPointApiTest` (`404` before `422`) & `ReportApiTest` (`403` message) PASS. |

### B. Frontend (Next.js 15) & System Integration

| ID | Penyebab Masalah | Dampak | Perbaikan | Verifikasi |
|---|---|---|---|---|
| **FE-C1** | Halaman terproteksi (`/dashboard`, `/my-reports`, `/reports/create`, `/admin/*`) menjalankan `useEffect` fetch di komponen induk sebelum `RouteGuard` mengevaluasi sesi/role. | Guest memicu request `401` dan user biasa pada `/admin/*` memicu request `403` yang tidak perlu. | Menambahkan guard `!authLoading && isAuthenticated` (user) dan `!authLoading && isAdmin` (admin) sebelum fetch + `AbortController`. | Browser QA `A4` & `B3` (**0 stray 401/403**) PASS. |
| **FE-H1** | `buildRefillPointFormData` melewatkan field `null` (`description`, `operating_hours`) dan `facilities: []` saat upload gambar edit lokasi. | Field tidak dapat dikosongkan ketika admin mengganti foto lokasi. | Mengirim string kosong `""` untuk nullable field, `clear_facilities="1"` untuk fasilitas kosong, dan `remove_image="1"` untuk penghapusan foto. | Live E2E `C4` PASS. |
| **FE-H2** | Tidak ada listener global untuk `401 Unauthorized` saat token kedaluwarsa di tengah sesi aktif. | UI tetap tampil seolah login meski semua API ditolak `401`. | Menambahkan `onUnauthorized` hook di `services/api.ts` yang terhubung ke `AuthContext` untuk membersihkan `sessionStorage` dan state user secara otomatis. | `tsc`, `eslint`, `build` & E2E auth PASS. |
| **FE-H3** | Halaman publik `/` dan `/explore` tidak mengirim `is_active=true&is_verified=true` ketika dibuka oleh admin yang login. | Admin melihat lokasi nonaktif/belum terverifikasi di halaman publik sehingga hitungan tidak konsisten dengan peta. | Menambahkan `is_active: true, is_verified: true` pada query publik `/` dan `/explore`, serta `listAll()` pada peta beranda. | Browser QA `C4` (10 lokasi konsisten) PASS. |
| **FE-H4** | Parameter URL tidak valid (`?page=abc` pada `/explore`, `?status=invalid` pada `/admin/reports`) dikirim mentah ke Laravel API. | Memicu error validasi `422` pada kunjungan URL rusak. | Menambahkan sanitizer `parsePositiveInt`, `parseCategoryParam`, dan whitelist `REPORT_STATUS_ORDER`, serta mencegah race condition sinkronisasi query URL pada `/explore`. | Browser QA `A2` & `C3` PASS. |
| **FE-M1–M13** | Beragam celah UX & responsivitas: tombol edit/hapus admin pada laporan user lain, halaman kosong pasca hapus item terakhir `page > 1`, absennya mobile cards pada `/admin/categories` & `/admin/users`, `<button>` bersarang di `<a>`, tidak adanya favicon `/icon.svg` (404 console error), popup marker saat koordinat sudah terpusat, modal bisa ditutup saat saving, dan timer toast belum dibersihkan. | Pengalaman mobile 375px kurang nyaman, HTML invalid, dan console error 404 favicon di setiap halaman. | Menambahkan `app/icon.svg`, mobile cards (`md:hidden`) pada `/admin/categories` & `/admin/users`, `buttonClassName` untuk `<Link>`, guard kepemilikan `user_id`, clamp pagination pasca hapus, `preventClose` pada `Modal`, edit/hapus foto di modal Edit Laporan, pratinjau foto lokasi di `/admin/locations`, filter `search`/`report_type` di `/admin/reports`, filter `role` + `reports_count` di `/admin/users`, dan perbaikan `RefillMapMarker`. | Browser QA `A1–A5`, `B1–B4`, `C1–C4`, dan 6 viewport (`19/19`) PASS. |

---

## 3. Hasil Pengujian Skenario End-to-End (Phase 3)

### Scenario A — Public Visitor
- [x] Membuka landing page (`/`): statistik live MySQL (`10` lokasi aktif terverifikasi, `4` kategori), kartu lokasi, dan preview peta 10 marker tampil bersih tanpa dummy data.
- [x] Melihat daftar lokasi (`/explore`), mencari lokasi (`"Taman"`), memfilter kategori, dan pagination server-side berfungsi tanpa reload halaman.
- [x] Melihat detail lokasi (`/locations/{id}`): informasi alamat, fasilitas, jam operasional, salin koordinat, arah Google Maps/OSM, dan peta Leaflet tampil utuh.
- [x] Membuka peta interaktif (`/map`): 10 marker dari MySQL tampil, klik item/marker membuka popup lengkap dengan tautan `Lihat Detail →`.

### Scenario B — User
- [x] Registrasi (`POST /api/register`): role dipaksa `user` (anti eskalasi admin), password di-hash, token Sanctum diterbitkan.
- [x] Login (`naufal@refillmap.local`) & redirect ke `/dashboard` menampilkan statistik laporan aktual.
- [x] Membuat laporan baru (JSON & `multipart/form-data` dengan foto yang dapat diakses via `/storage/...`), melihat riwayat di `/my-reports`, mengubah laporan berstatus `pending`, dan menghapus laporan `pending`.
- [x] Logout mencabut token aktif di database sehingga pemakaian ulang token ditolak `401`.

### Scenario C — Administrator
- [x] Login admin (`admin@refillmap.local`) & membuka `/admin` menampilkan statistik aktual dari MySQL, grafik sebaran kategori, dan daftar laporan menunggu.
- [x] CRUD lokasi (termasuk upload gambar, ganti gambar, hapus fasilitas, ubah status aktif/verifikasi, `CoordinatePicker` dalam modal, proteksi `409` saat punya laporan, hapus lokasi tanpa laporan).
- [x] CRUD kategori (tambah, ubah, proteksi `409` saat dipakai lokasi, hapus kategori kosong).
- [x] Melihat laporan (filter status, jenis laporan, dan pencarian) serta mengubah status & `admin_note` (`PATCH /api/reports/{id}/status`).
- [x] Melihat daftar pengguna (`/admin/users`) lengkap dengan filter peran, pencarian, dan jumlah laporan (`reports_count`) tanpa field sensitif.

### Scenario D — Security
- [x] Guest mengakses `/api/user`, `/api/reports`, `/api/users`, `/api/dashboard/stats`, `POST /api/refill-points`, `POST /api/categories` → ditolak **`401 Unauthorized`**.
- [x] User biasa mengakses endpoint admin & `PATCH /api/reports/{id}/status` → ditolak **`403 Forbidden`**.
- [x] User lain mencoba melihat/mengubah/menghapus laporan orang lain (uji IDOR) → ditolak **`403 Forbidden`**.
- [x] Pemilik mencoba mengubah/menghapus laporan berstatus `in_progress`, `resolved`, atau `rejected` → ditolak **`403 Forbidden`**.
- [x] User mencoba melapor lokasi nonaktif/belum terverifikasi → ditolak **`422 Unprocessable Entity`**.
- [x] Token tidak valid → **`401 Unauthorized`**; input tidak valid → **`422 Unprocessable Entity`**; CORS menolak origin tidak tepercaya.

---

## 4. Hasil Pengujian Responsif 6 Viewport (Phase 5)

Seluruh pengujian dijalankan pada Chromium Headless dengan pengecekan `document.documentElement.scrollWidth <= window.innerWidth`:

| Device | Viewport | Rute yang Diuji | Horizontal Overflow | Status |
|---|---|---|---|---|
| **Small Mobile** | `375 × 812` | `/`, `/explore`, `/map`, `/admin`, `/admin/locations`, `/admin/categories`, `/admin/reports`, `/admin/users` | `0 px` | PASS |
| **Mobile** | `390 × 844` | `/`, `/explore`, `/map`, `/admin/categories`, `/admin/users` | `0 px` | PASS |
| **Tablet** | `768 × 1024` | `/`, `/explore`, `/map`, `/admin` | `0 px` | PASS |
| **Laptop** | `1366 × 768` | `/`, `/explore`, `/admin/locations` | `0 px` | PASS |
| **Desktop** | `1440 × 900` | `/`, `/map`, `/admin` (termasuk modal `CoordinatePicker`) | `0 px` | PASS |
| **Large Desktop** | `1920 × 1080` | `/`, `/explore`, `/admin` | `0 px` | PASS |

---

## 5. Catatan Dependency Security Audit (Phase 6)

Hasil audit dependensi (`composer audit` & `npm audit --omit=dev`) per 28 Desember 2026:

1. **Backend (`composer audit`):**
   - `league/commonmark` (`>=2.3.0, <2.12.0` — advisory medium `GHSA-5gh6-chcf-gvwv` pada Embed extension; dependensi transitif Laravel framework dan tidak digunakan oleh API JSON RefillMap). Dapat diperbarui saat rilis patch `league/commonmark >= 2.12.0` dengan `composer update league/commonmark`.
2. **Frontend (`npm audit --omit=dev`):**
   - `next@15.3.4` (beserta sub-dependensi `postcss` & `sharp`) memiliki advisory keamanan pada rilis `15.3.4` yang telah diperbaiki pada rilis patch `next@15.5.x`. Direkomendasikan melakukan pembaruan versi `next` ke `15.5.x` terbaru sebelum deployment produksi publik (setelah regresi singkat diuji).
