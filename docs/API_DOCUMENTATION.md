# RefillMap — Complete RESTful API Documentation

**Base URL (Production — Skalo):** `https://refillmap-api.studenthub.my.id/api`  
**Base URL (Local Development):** `http://localhost:8000/api`  
**Frontend Live (Vercel):** `https://refillmap.studenthub.my.id`  
**Postman Docs (Production):** https://documenter.getpostman.com/view/58869952/2sBYPzXBY6  
**Postman Docs (Local):** https://documenter.getpostman.com/view/58869952/2sBYPzXBTm  
**Authentication:** Laravel Sanctum Personal Access Token (`Authorization: Bearer <token>`)  
**Content Format:** `application/json` (`multipart/form-data` untuk unggah foto lokasi/laporan; tersimpan di disk `public` lokal atau **Skalo S3 Object Storage** pada produksi)  
**Rate Limiting:** `20 req/menit` pada `/login` & `/register`; `120 req/menit` pada endpoint API lainnya.

---

## 1. Standar Header & Format Respons

### Header Standar
```http
Accept: application/json
Content-Type: application/json
Authorization: Bearer <SANCTUM_TOKEN>   # Wajib pada endpoint terproteksi
```

### Format Respons JSON
- **Sukses (`200` / `201`):**
  ```json
  { "success": true, "message": "Pesan sukses", "data": {} }
  ```
- **Paginated (`200`):**
  ```json
  {
    "success": true,
    "message": "Data berhasil diambil",
    "data": [],
    "meta": { "current_page": 1, "per_page": 10, "total": 10, "last_page": 1 }
  }
  ```
- **Validation Error (`422`):**
  ```json
  { "success": false, "message": "Validasi gagal", "errors": { "field": ["Pesan error"] } }
  ```
- **Error Umum (`401`, `403`, `404`, `405`, `409`, `413`, `429`, `500`):**
  ```json
  { "success": false, "message": "Pesan kesalahan" }
  ```

---

## 2. Daftar Lengkap Endpoint (23 Routes)

### A. Authentication

| Method | Endpoint | Akses | Status | Deskripsi |
|---|---|---|---|---|
| `POST` | `/api/register` | Guest (`throttle:20,1`) | `201` | Registrasi user baru (role dipaksa `user`); mengembalikan `data.user` lalu user login via `/api/login` |
| `POST` | `/api/login` | Guest (`throttle:20,1`) | `200` | Autentikasi email & password + token Sanctum (`Bearer`) |
| `POST` | `/api/logout` | `auth:sanctum` | `200` | Mencabut Personal Access Token yang sedang aktif |
| `GET` | `/api/user` | `auth:sanctum` | `200` | Mengambil profil pengguna yang sedang login |
| `PUT` | `/api/user` | `auth:sanctum` | `200` | Memperbarui profil (`name`, `email`) dan opsional ganti kata sandi (`current_password`, `password`, `password_confirmation`) |

### B. Refill Points (Lokasi Isi Ulang)

| Method | Endpoint | Akses | Status | Deskripsi |
|---|---|---|---|---|
| `GET` | `/api/refill-points` | Publik / Admin-aware | `200` | Daftar lokasi (`search`, `category_id`, `page`, `per_page`; admin-only: `is_active`, `is_verified`) |
| `GET` | `/api/refill-points/{id}` | Publik / Admin-aware | `200` | Detail lokasi (`404` bagi non-admin jika nonaktif / belum terverifikasi) |
| `POST` | `/api/refill-points` | Admin | `201` | Tambah lokasi baru (JSON atau `multipart/form-data` untuk `image`) |
| `PUT` | `/api/refill-points/{id}` | Admin | `200` | Ubah lokasi (untuk unggah file pakai `POST` + `_method=PUT`; dukung `remove_image=1`, `clear_facilities=1`) |
| `DELETE` | `/api/refill-points/{id}` | Admin | `200` | Hapus lokasi (`409 Conflict` bila masih memiliki laporan terkait) |

**Aturan Validasi Kunci `refill-points`:**
- `category_id`: required integer, exists di `categories.id`.
- `name`: required string max 150 (`slug` otomatis unik).
- `address`: required string max 2000.
- `latitude`: required numeric between `-90` dan `90` (tersimpan `DECIMAL(10,7)`, dikembalikan `float`).
- `longitude`: required numeric between `-180` dan `180` (tersimpan `DECIMAL(10,7)`, dikembalikan `float`).
- `facilities`: optional array of strings (max 100/item); mendukung `clear_facilities=1` saat `multipart/form-data`.
- `image`: optional uploaded image file (`jpg,jpeg,png,webp`, max `2048` KB). String path sembarangan ditolak `422`.

### C. Categories (Kategori Lokasi)

| Method | Endpoint | Akses | Status | Deskripsi |
|---|---|---|---|---|
| `GET` | `/api/categories` | Publik | `200` | Daftar kategori (`search`, `page`, `per_page`) + `refill_points_count` |
| `GET` | `/api/categories/{id}` | Publik | `200` | Detail kategori + `refill_points_count` |
| `POST` | `/api/categories` | Admin | `201` | Tambah kategori baru (`name` unik, `slug` otomatis unik) |
| `PUT` | `/api/categories/{id}` | Admin | `200` | Perbarui kategori (`404` sebelum `422` bila ID tidak ada) |
| `DELETE` | `/api/categories/{id}` | Admin | `200` | Hapus kategori (`409 Conflict` bila masih dipakai `refill_points`) |

### D. Reports (Laporan Kondisi Lokasi)

| Method | Endpoint | Akses | Status | Deskripsi |
|---|---|---|---|---|
| `GET` | `/api/reports` | `auth:sanctum` | `200` | Daftar laporan (user: milik sendiri; admin: seluruh sistem; filter `status`, `report_type`, `refill_point_id`, `search`) |
| `GET` | `/api/reports/{id}` | Pemilik / Admin | `200` | Detail laporan (`403` jika milik user lain) |
| `POST` | `/api/reports` | `auth:sanctum` | `201` | Buat laporan baru (status otomatis `pending`; non-admin hanya boleh melapor lokasi aktif & terverifikasi) |
| `PUT` | `/api/reports/{id}` | Pemilik (`pending`) | `200` | Ubah laporan milik sendiri selama `pending` (`POST` + `_method=PUT` untuk foto; dukung `remove_photo=true`) |
| `DELETE` | `/api/reports/{id}` | Pemilik (`pending`) | `200` | Hapus laporan milik sendiri selama `pending` (`403` jika bukan pemilik atau bukan `pending`) |
| `PATCH` | `/api/reports/{id}/status` | Admin | `200` | Perbarui `status` (`pending`, `in_progress`, `resolved`, `rejected`) & `admin_note` |

### E. Users & Dashboard Statistics (Admin Only)

| Method | Endpoint | Akses | Status | Deskripsi |
|---|---|---|---|---|
| `GET` | `/api/users` | Admin | `200` | Daftar pengguna terdaftar (`search`, `role`, `page`, `per_page`) + `reports_count` (tanpa field sensitif) |
| `GET` | `/api/dashboard/stats` | Admin | `200` | Statistik agregat aktual dari database (MySQL lokal / PostgreSQL 18 produksi): `total_refill_points`, `total_categories`, `total_users`, `total_reports`, `pending_reports` |

---

## 3. Contoh Request Cepat (`curl`)

Ganti `https://refillmap-api.studenthub.my.id/api` dengan `http://localhost:8000/api` untuk pengujian lokal:

```bash
# 1. Login Admin
curl -X POST https://refillmap-api.studenthub.my.id/api/login \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@refillmap.local","password":"Admin123!"}'

# 2. Cari Lokasi Publik dengan Filter Kategori & Pagination
curl -H "Accept: application/json" \
  "https://refillmap-api.studenthub.my.id/api/refill-points?search=Taman&category_id=1&page=1&per_page=10"

# 3. Ambil Statistik Dashboard (Admin)
curl -H "Accept: application/json" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  https://refillmap-api.studenthub.my.id/api/dashboard/stats
```

---

## 4. Koleksi Postman Siap Impor (Auto-Generated Docs)

File JSON siap impor ke aplikasi **Postman** tersedia di direktori `docs/postman/`:

1. **Collection (Postman v2.1):** [`docs/postman/RefillMap_API.postman_collection.json`](postman/RefillMap_API.postman_collection.json) — memuat seluruh 23 endpoint API (34 skenario termasuk upload `multipart/form-data` & pengujian keamanan negatif `401`/`403`/`422`), deskripsi tiap endpoint, contoh response tersimpan (*Saved Examples*), dan script otomatis penyimpan `user_token`, `admin_token`, serta ID resource hasil CRUD.
2. **Environment Production (Skalo):** [`docs/postman/RefillMap_Production.postman_environment.json`](postman/RefillMap_Production.postman_environment.json) — konfigurasi `base_url` produksi (`https://refillmap-api.studenthub.my.id/api`).
3. **Environment Lokal:** [`docs/postman/RefillMap_Local.postman_environment.json`](postman/RefillMap_Local.postman_environment.json) — konfigurasi `base_url` lokal (`http://localhost:8000/api`).

Detail spesifikasi mendalam per modul juga tersedia pada [BACKEND_AND_CORE_API.md](BACKEND_AND_CORE_API.md) dan [AUTH_REPORTS_AND_ADMIN_API.md](AUTH_REPORTS_AND_ADMIN_API.md).
