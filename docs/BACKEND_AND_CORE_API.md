# RefillMap — Dokumentasi Backend & Core API

Dokumen ini mendokumentasikan fondasi backend **Laravel 12**, struktur database **MySQL**, mekanisme autentikasi **Laravel Sanctum**, konfigurasi **CORS**, dan spesifikasi lengkap **Core API** (`Refill Points` dan `Categories`) yang dibangun sebagai fondasi tim RefillMap.

Kontrak sistem dan ERD utama tetap mengacu pada [RefillMap_ERD_API_Specification.md](../RefillMap_ERD_API_Specification.md).

---

## 1. Stack & Konfigurasi Fondasi

| Komponen | Nilai / Konfigurasi |
|---|---|
| Framework | Laravel `12.x` (`12.78.0`) |
| Runtime | PHP `>= 8.2` (teruji PHP `8.3.33`) |
| Autentikasi API | Laravel Sanctum `^4.5` (Personal Access Token / Bearer) |
| Database | MySQL `8.0+` (`utf8mb4_unicode_ci`) |
| Testing DB | MySQL terpisah `refillmap_test` (di-force pada `backend/phpunit.xml`) |
| Code Formatter | Laravel Pint (`./vendor/bin/pint`) |
| API Prefix | `/api` (Base URL lokal: `http://localhost:8000/api`) |

### Konfigurasi Inti Laravel 12

- **Routing & Exception Handling (`backend/bootstrap/app.php`):**
  - Mendaftarkan `routes/api.php` dengan prefix `/api`.
  - Mendaftarkan middleware alias `admin` → `App\Http\Middleware\EnsureUserIsAdmin`.
  - Mengonfigurasi `redirectGuestsTo()` agar request ke `/api/*` selalu melempar `AuthenticationException` (JSON `401`) dan tidak pernah redirect ke halaman login HTML.
  - Global exception renderer memastikan semua error API (`400`, `401`, `403`, `404`, `405`, `409`, `422`, `429`, `500`) selalu mengembalikan JSON konsisten tanpa membocorkan stack trace/detail internal server.
- **CORS (`backend/config/cors.php`):**
  - Path: `['api/*', 'sanctum/csrf-cookie']`.
  - Allowed methods: `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
  - Allowed headers: `Accept, Authorization, Content-Type, Origin, X-Requested-With`.
  - Allowed origins dikontrol melalui environment variable `CORS_ALLOWED_ORIGINS` (default `http://localhost:3000,http://127.0.0.1:3000`), bukan wildcard `*`.
- **Sanctum (`backend/config/sanctum.php`):**
  - Masa berlaku token dikontrol melalui `SANCTUM_TOKEN_EXPIRATION` (default `1440` menit / 24 jam).
- **Reusable Response Trait (`backend/app/Traits/ApiResponse.php`):**
  - Menyediakan `successResponse()`, `paginatedResponse()`, dan `errorResponse()` agar seluruh controller (termasuk modul Agent Mail) memakai format JSON yang seragam.

---

## 2. Struktur Database & Relasi (MySQL)

### Tabel Domain Utama

1. **`users`**
   - Kolom: `id`, `name` (`VARCHAR(100)`), `email` (`VARCHAR(150) UNIQUE`), `email_verified_at` (`TIMESTAMP NULL`), `password` (`VARCHAR(255)`), `role` (`ENUM('admin','user') DEFAULT 'user'`), `remember_token`, `created_at`, `updated_at`.
   - Index: `email` (unique), `role`.
   - Keamanan model `User`: kolom `role` **sengaja tidak dimasukkan ke `$fillable`** untuk mencegah mass-assignment privilege escalation; password otomatis di-hash (`'password' => 'hashed'`) dan disembunyikan (`$hidden`).

2. **`categories`**
   - Kolom: `id`, `name` (`VARCHAR(100) UNIQUE`), `slug` (`VARCHAR(120) UNIQUE`), `description` (`TEXT NULL`), `created_at`, `updated_at`.

3. **`refill_points`**
   - Kolom: `id`, `category_id` (`BIGINT UNSIGNED FK → categories.id`), `name` (`VARCHAR(150)`), `slug` (`VARCHAR(180) UNIQUE`), `description` (`TEXT NULL`), `address` (`TEXT`), `latitude` (`DECIMAL(10,7)`), `longitude` (`DECIMAL(10,7)`), `operating_hours` (`VARCHAR(150) NULL`), `facilities` (`JSON NULL`), `image` (`VARCHAR(255) NULL`), `is_active` (`BOOLEAN DEFAULT true`), `is_verified` (`BOOLEAN DEFAULT false`), `created_at`, `updated_at`.
   - Index: `category_id` (FK), `name`, `slug` (unique), composite `(is_active, is_verified)`, composite `(latitude, longitude)`.

4. **`reports`**
   - Kolom: `id`, `user_id` (`BIGINT UNSIGNED FK → users.id`), `refill_point_id` (`BIGINT UNSIGNED FK → refill_points.id`), `report_type` (`ENUM('not_operating','damaged_facility','incorrect_information','unavailable_water','other')`), `description` (`TEXT`), `photo` (`VARCHAR(255) NULL`), `status` (`ENUM('pending','in_progress','resolved','rejected') DEFAULT 'pending'`), `admin_note` (`TEXT NULL`), `created_at`, `updated_at`.
   - Index: `user_id`, `refill_point_id`, `status`, composite `(user_id, status)`, composite `(refill_point_id, status)`.

5. **Tabel Pendukung Framework & Sanctum**
   - `personal_access_tokens`, `password_reset_tokens`, `sessions`, `cache`, `jobs`.

### Aturan Foreign Key & Integritas Data

| Foreign Key | On Delete | On Update | Dampak Bisnis |
|---|---|---|---|
| `refill_points.category_id` → `categories.id` | `RESTRICT` | `CASCADE` | Kategori yang masih dipakai lokasi tidak bisa dihapus (`409 Conflict`). |
| `reports.user_id` → `users.id` | `RESTRICT` | `CASCADE` | User yang masih memiliki laporan tidak bisa dihapus sembarangan. |
| `reports.refill_point_id` → `refill_points.id` | `RESTRICT` | `CASCADE` | Lokasi yang masih memiliki laporan tidak bisa dihapus (`409 Conflict`). |

### Relasi Eloquent

- `Category::refillPoints()` → `hasMany(RefillPoint::class)`
- `RefillPoint::category()` → `belongsTo(Category::class)`
- `RefillPoint::reports()` → `hasMany(Report::class)`
- `User::reports()` → `hasMany(Report::class)`
- `Report::user()` → `belongsTo(User::class)`
- `Report::refillPoint()` → `belongsTo(RefillPoint::class)`

---

## 3. Standar Response JSON & HTTP Status Code

### Format Success

```json
{
  "success": true,
  "message": "Detail lokasi berhasil diambil",
  "data": {}
}
```

### Format Paginated

```json
{
  "success": true,
  "message": "Data lokasi berhasil diambil",
  "data": [],
  "meta": {
    "current_page": 1,
    "per_page": 10,
    "total": 10,
    "last_page": 1
  }
}
```

### Format Validation Error (`422`)

```json
{
  "success": false,
  "message": "Validasi gagal",
  "errors": {
    "name": [
      "Nama lokasi wajib diisi"
    ]
  }
}
```

### Format Error Lainnya (`401`, `403`, `404`, `409`, `500`)

```json
{
  "success": false,
  "message": "Anda tidak memiliki akses"
}
```

| HTTP Status | Penggunaan |
|---|---|
| `200 OK` | GET, PUT, dan DELETE berhasil (JSON envelope konsisten) |
| `201 Created` | POST berhasil membuat resource baru |
| `401 Unauthorized` | Belum login atau Bearer token tidak valid / kedaluwarsa |
| `403 Forbidden` | Sudah login namun bukan role `admin` pada endpoint admin |
| `404 Not Found` | Resource tidak ditemukan (atau lokasi nonaktif/belum terverifikasi diakses non-admin) |
| `409 Conflict` | Penghapusan ditolak karena masih memiliki relasi aktif (`refill_points` / `reports`) |
| `422 Unprocessable Entity` | Validasi body atau query parameter gagal |
| `500 Internal Server Error` | Kesalahan internal server (pesan disanitasi) |

> **Catatan Konsistensi `DELETE` (`200` vs `204`):** Spesifikasi ERD menyebut `204 No Content`, sedangkan standar response JSON di Master Prompt mendefinisikan envelope `{ success, message, data }` dengan status `200`. Implementasi saat ini mengembalikan `200 OK` dengan `{ "success": true, "message": "...", "data": null }` agar klien Fetch API Next.js selalu menerima JSON valid tanpa error parsing body kosong.

---

## 4. Daftar Core API Endpoints

Header standar untuk semua request:

```http
Accept: application/json
Content-Type: application/json
```

Header tambahan untuk endpoint admin (atau akses admin pada `GET`):

```http
Authorization: Bearer <SANCTUM_PERSONAL_ACCESS_TOKEN>
```

---

### A. Refill Points API

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| `GET` | `/api/refill-points` | Publik (Token-aware Admin) | Daftar lokasi dengan search, filter, pagination |
| `GET` | `/api/refill-points/{id}` | Publik (Token-aware Admin) | Detail lokasi beserta objek kategori |
| `POST` | `/api/refill-points` | Admin (`auth:sanctum`, `admin`) | Menambahkan lokasi baru |
| `PUT` | `/api/refill-points/{id}` | Admin (`auth:sanctum`, `admin`) | Memperbarui data, status aktif, dan verifikasi lokasi |
| `DELETE` | `/api/refill-points/{id}` | Admin (`auth:sanctum`, `admin`) | Menghapus lokasi (ditolak `409` jika punya laporan) |

#### Query Parameters `GET /api/refill-points`

| Parameter | Tipe / Aturan | Akses | Keterangan |
|---|---|---|---|
| `search` | `string` (max 150) | Publik | Mencari substring pada `name` atau `address` |
| `category_id` | `integer` (`exists:categories,id`) | Publik | Filter lokasi berdasarkan ID kategori |
| `page` | `integer` (`min:1`) | Publik | Nomor halaman (default `1`) |
| `per_page` | `integer` (`min:1,max:100`) | Publik | Jumlah item per halaman (default `10`, maks `100`) |
| `is_active` | `boolean` (`true/false/1/0`) | **Admin only** | Filter status operasional (diabaikan untuk non-admin) |
| `is_verified` | `boolean` (`true/false/1/0`) | **Admin only** | Filter status verifikasi (diabaikan untuk non-admin) |

**Aturan Akses Publik vs Admin:**
- Guest dan user biasa **hanya** menerima lokasi dengan `is_active = true` dan `is_verified = true`, baik pada list (`GET /api/refill-points`) maupun detail (`GET /api/refill-points/{id}`). Mengirim `is_active=false` atau `is_verified=false` tanpa token admin tidak dapat melewati pembatasan ini.
- Admin dengan Bearer token valid dapat melihat seluruh lokasi (aktif, nonaktif, terverifikasi, belum terverifikasi) dan memfilter berdasarkan `is_active` / `is_verified`.

**Koordinasi Peta Interaktif (Agent Farid):**
- Halaman `/map` dapat meminta `GET /api/refill-points?per_page=100` (beserta filter `search` / `category_id` jika diperlukan) sehingga hingga 100 marker publik dapat dimuat sekaligus dalam satu request. Jika `meta.last_page > 1`, frontend dapat mengambil halaman berikutnya berdasarkan `meta`.

#### Request Body `POST /api/refill-points` & `PUT /api/refill-points/{id}`

```json
{
  "category_id": 1,
  "name": "Refill Station Taman Kota",
  "description": "Tempat isi ulang air minum umum",
  "address": "Taman Kota, Malang",
  "latitude": -7.9797,
  "longitude": 112.6304,
  "operating_hours": "08:00 - 17:00",
  "facilities": [
    "Free Drinking Water",
    "Bottle Refill"
  ],
  "image": null,
  "is_active": true,
  "is_verified": false
}
```

Validasi utama:
- `category_id`: wajib, integer, harus ada di tabel `categories`.
- `name`: wajib, string, maks 150 karakter (`slug` dibuat otomatis dan dijamin unik).
- `address`: wajib, string, maks 2000 karakter.
- `latitude`: wajib, numerik, rentang `-90` sampai `90`.
- `longitude`: wajib, numerik, rentang `-180` sampai `180`.
- `facilities`: opsional, array berisi string (maks 100 karakter/item).
- `image`: opsional, string path (maks 255) atau file upload `jpg/jpeg/png/webp` maks 2 MB (`multipart/form-data`).
- `is_active`: opsional boolean (default `true` saat create).
- `is_verified`: opsional boolean (default `false` saat create).

---

### B. Categories API

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| `GET` | `/api/categories` | Publik | Daftar kategori dengan search, pagination, dan `refill_points_count` |
| `GET` | `/api/categories/{id}` | Publik | Detail kategori |
| `POST` | `/api/categories` | Admin (`auth:sanctum`, `admin`) | Menambahkan kategori baru |
| `PUT` | `/api/categories/{id}` | Admin (`auth:sanctum`, `admin`) | Memperbarui kategori |
| `DELETE` | `/api/categories/{id}` | Admin (`auth:sanctum`, `admin`) | Menghapus kategori (ditolak `409` jika dipakai refill point) |

#### Query Parameters `GET /api/categories`

| Parameter | Tipe / Aturan | Keterangan |
|---|---|---|
| `search` | `string` (max 100) | Cari berdasarkan `name` atau `description` |
| `page` | `integer` (`min:1`) | Nomor halaman (default `1`) |
| `per_page` | `integer` (`min:1,max:100`) | Jumlah data per halaman (default `15`, maks `100`) |

> Catatan `refill_points_count`: untuk pengunjung publik menghitung lokasi aktif & terverifikasi saja; untuk admin menghitung seluruh lokasi dalam kategori tersebut.

#### Request Body `POST /api/categories` & `PUT /api/categories/{id}`

```json
{
  "name": "Campus Refill Station",
  "description": "Tempat isi ulang air minum di lingkungan kampus"
}
```

---

## 5. Panduan Handoff Tim

### Untuk Agent 03 (Mail — Auth, Reports, Dashboard, Users)
- Gunakan trait `App\Traits\ApiResponse` agar seluruh response Auth, Reports, Dashboard, dan Users konsisten 100%.
- Model `User` sudah memakai `HasApiTokens`, `role` (`User::ROLE_ADMIN`, `User::ROLE_USER`), helper `isAdmin()` / `isUser()`, dan proteksi mass-assignment `role`.
- Model `Report` sudah dilengkapi konstanta `Report::TYPES`, `Report::STATUSES`, relasi `user()` & `refillPoint()`, serta helper `isPending()`.
- Middleware `'admin'` (`EnsureUserIsAdmin`) sudah terdaftar di `bootstrap/app.php` dan siap dipakai pada route grup `['auth:sanctum', 'admin']` (misalnya `PATCH /api/reports/{id}/status`, `GET /api/dashboard/stats`, `GET /api/users`).
- Jangan mengubah skema migration yang sudah ada; tambahkan controller, Form Request, Policy (misal `ReportPolicy`), Resource, dan route baru langsung pada `backend/routes/api.php`.

### Untuk Agent 02 (Syahrial — Frontend Next.js) & Agent 04 (Farid — Interactive Map)
- Set `NEXT_PUBLIC_API_URL=http://localhost:8000/api` di frontend.
- CORS sudah mengizinkan `http://localhost:3000` dan `http://127.0.0.1:3000` beserta header `Authorization` dan `Content-Type`.
- Selalu baca data dari `json.data` dan metadata pagination dari `json.meta` (`current_page`, `per_page`, `total`, `last_page`).
- Untuk peta (`/map`), panggil `GET /api/refill-points?per_page=100` (koordinat `latitude` dan `longitude` dikembalikan sebagai tipe numerik `float`).
- Saat halaman admin (`/admin/locations`) memanggil `GET /api/refill-points`, sertakan header `Authorization: Bearer <token>` agar lokasi nonaktif & belum terverifikasi ikut tampil dan filter `is_active` / `is_verified` aktif.
