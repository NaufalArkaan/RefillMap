# RefillMap — Dokumentasi Autentikasi, Otorisasi, Pelaporan, Pengguna & Statistik Dashboard

Dokumen ini mendokumentasikan modul backend **Autentikasi (`Auth`)**, **Otorisasi Berbasis Peran & Kepemilikan (`Middleware` + `ReportPolicy`)**, **Manajemen Laporan (`Reports`)**, **Direktori Pengguna (`Users`)**, **Statistik Dashboard Admin (`Dashboard Stats`)**, serta **Panduan Pengujian (PHPUnit & Postman / Thunder Client)**.

Seluruh endpoint mengikuti kontrak pada [RefillMap_ERD_API_Specification.md](../RefillMap_ERD_API_Specification.md) dan kompatibel penuh dengan service layer frontend Next.js ([FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md)).

---

## 1. Arsitektur Autentikasi & Keamanan

- **Mekanisme Token**: Laravel Sanctum Personal Access Token (`Authorization: Bearer <token>`).
- **Masa Berlaku Token**: Dikontrol melalui `SANCTUM_TOKEN_EXPIRATION` di `backend/.env` (default `1440` menit / 24 jam).
- **Hashing Kata Sandi**: Menggunakan mekanisme hashing bawaan Laravel (`bcrypt` / cast `'password' => 'hashed'` pada model `User`). Kolom `password` dan `remember_token` tidak pernah dikirim dalam response API (`UserResource` & `$hidden`).
- **Proteksi Privilege Escalation**:
  - Kolom `role` dikecualikan dari `$fillable` pada model `User`.
  - `AuthController::register` selalu menetapkan `role = 'user'` secara eksplisit di sisi server dan mengabaikan field `role` apa pun dari klien.
- **Pencabutan Token (`Logout`)**: `POST /api/logout` menghapus token akses yang sedang digunakan (`currentAccessToken()->delete()`) sehingga token tersebut langsung ditolak (`401 Unauthorized`) pada request berikutnya, tanpa memutus sesi perangkat lain milik user yang sama.
- **Rate Limiting**: Endpoint autentikasi publik (`/api/register` dan `/api/login`) dilindungi middleware `throttle:60,1`.

---

## 2. Mekanisme Otorisasi & Pencegahan IDOR

Sistem menerapkan dua lapis otorisasi di backend:

1. **Role Middleware (`auth:sanctum` + `admin` / `EnsureUserIsAdmin`)**:
   - Menolak guest tanpa token / token tidak valid dengan `401 Unauthorized`.
   - Menolak akun berperan `user` pada seluruh endpoint administratif (`PATCH /api/reports/{id}/status`, `GET /api/users`, `GET /api/dashboard/stats`, serta CRUD `refill-points` dan `categories`) dengan `403 Forbidden`.
2. **Resource & Ownership Policy (`App\Policies\ReportPolicy`)**:
   - `viewAny`: Mengizinkan user terautentikasi; query `GET /api/reports` secara otomatis membatasi data hanya `WHERE user_id = auth()->id()` untuk role `user`, sedangkan `admin` melihat seluruh laporan.
   - `view`: Hanya pemilik laporan (`report.user_id === user.id`) atau `admin` yang dapat mengakses `GET /api/reports/{id}`. Akses ke laporan pengguna lain ditolak `403 Forbidden` (mencegah IDOR).
   - `update` & `delete`: Hanya pemilik laporan (`report.user_id === user.id`) yang dapat mengubah atau menghapus laporannya, **dan hanya selama status laporan masih `pending`**. Jika laporan milik orang lain atau status sudah `in_progress` / `resolved` / `rejected`, backend menolak dengan `403 Forbidden`.
   - `updateStatus`: Hanya `admin` yang dapat memperbarui `status` dan `admin_note` melalui `PATCH /api/reports/{id}/status`.

---

## 3. Spesifikasi Endpoint API

Header standar:

```http
Accept: application/json
Content-Type: application/json
```

Header untuk endpoint terproteksi:

```http
Authorization: Bearer <SANCTUM_PERSONAL_ACCESS_TOKEN>
```

---

### A. Authentication API

| Method | Endpoint | Akses | Status Sukses | Fungsi |
|---|---|---|---|---|
| `POST` | `/api/register` | Guest | `201 Created` | Registrasi akun `user` baru + terbitkan token |
| `POST` | `/api/login` | Guest | `200 OK` | Verifikasi kredensial + terbitkan token |
| `POST` | `/api/logout` | `auth:sanctum` | `200 OK` | Mencabut Personal Access Token aktif |
| `GET` | `/api/user` | `auth:sanctum` | `200 OK` | Mengambil profil pengguna yang sedang login |

#### 1. `POST /api/register`

Aturan validasi (`RegisterRequest`):
- `name`: wajib, string, maks `100` karakter.
- `email`: wajib, format email valid, maks `150` karakter, unik pada tabel `users` (dinormalisasi ke huruf kecil).
- `password`: wajib, string, min `8` karakter, maks `128` karakter, wajib mengandung kombinasi huruf (`letters()`) dan angka (`numbers()`), serta cocok dengan `password_confirmation` (`confirmed`).

Contoh Request:
```json
{
  "name": "Ismail Pratama",
  "email": "ismail@example.com",
  "password": "Password123!",
  "password_confirmation": "Password123!"
}
```

Contoh Response (`201 Created`):
```json
{
  "success": true,
  "message": "Registrasi berhasil",
  "data": {
    "user": {
      "id": 5,
      "name": "Ismail Pratama",
      "email": "ismail@example.com",
      "role": "user",
      "created_at": "2026-12-26T15:00:00.000000Z",
      "updated_at": "2026-12-26T15:00:00.000000Z"
    },
    "token": "1|<plain-text-sanctum-token>"
  }
}
```

#### 2. `POST /api/login`

Aturan validasi (`LoginRequest`):
- `email`: wajib, format email valid, maks `150` karakter.
- `password`: wajib, string.

Jika email tidak ditemukan atau password tidak cocok, mengembalikan `401 Unauthorized`:
```json
{
  "success": false,
  "message": "Email atau kata sandi salah"
}
```

#### 3. `POST /api/logout`

Response (`200 OK`):
```json
{
  "success": true,
  "message": "Logout berhasil",
  "data": null
}
```

#### 4. `GET /api/user`

Response (`200 OK`):
```json
{
  "success": true,
  "message": "Profil pengguna berhasil diambil",
  "data": {
    "id": 2,
    "name": "Naufal Pratama",
    "email": "naufal@refillmap.local",
    "role": "user",
    "created_at": "2026-12-26T14:00:00.000000Z",
    "updated_at": "2026-12-26T14:00:00.000000Z"
  }
}
```

---

### B. Reports API

| Method | Endpoint | Akses | Status Sukses | Fungsi |
|---|---|---|---|---|
| `GET` | `/api/reports` | `auth:sanctum` | `200 OK` | Daftar laporan (milik sendiri untuk `user`, semua untuk `admin`) |
| `GET` | `/api/reports/{id}` | Pemilik / Admin | `200 OK` | Detail laporan beserta relasi `user` dan `refill_point` |
| `POST` | `/api/reports` | `auth:sanctum` | `201 Created` | Membuat laporan baru (status otomatis `pending`) |
| `PUT` | `/api/reports/{id}` | Pemilik (`pending`) | `200 OK` | Mengubah laporan sendiri selama status `pending` |
| `DELETE` | `/api/reports/{id}` | Pemilik (`pending`) | `200 OK` | Menghapus laporan sendiri selama status `pending` |
| `PATCH` | `/api/reports/{id}/status` | Admin (`auth:sanctum`, `admin`) | `200 OK` | Memperbarui status laporan dan `admin_note` |

#### Query Parameters `GET /api/reports`

| Parameter | Tipe / Aturan | Keterangan |
|---|---|---|
| `status` | `pending \| in_progress \| resolved \| rejected` | Filter berdasarkan status laporan |
| `report_type` | `not_operating \| damaged_facility \| incorrect_information \| unavailable_water \| other` | Filter berdasarkan jenis laporan |
| `refill_point_id` | `integer` (`exists:refill_points,id`) | Filter berdasarkan ID lokasi |
| `search` | `string` (max `150`) | Cari pada deskripsi, catatan admin, nama/alamat lokasi, dan (khusus admin) nama/email pelapor |
| `page` | `integer` (`min:1`) | Nomor halaman (default `1`) |
| `per_page` | `integer` (`min:1,max:100`) | Jumlah item per halaman (default `10`) |

#### Validasi `POST /api/reports` (`StoreReportRequest`)
- `refill_point_id`: wajib, integer, harus terdaftar di `refill_points.id`.
- `report_type`: wajib, salah satu dari `not_operating`, `damaged_facility`, `incorrect_information`, `unavailable_water`, `other`.
- `description`: wajib, string, maks `5000` karakter.
- `photo`: opsional, **harus berupa file gambar unggahan** (`file`, `image`, `mimes:jpg,jpeg,png,webp`, maks `2048` KB / 2 MB). String path ditolak (`422`) untuk mencegah manipulasi path file.
- `status` & `admin_note`: tidak dapat diatur oleh user; backend selalu menetapkan `status = 'pending'` dan `admin_note = null`.

> **Upload Foto (`multipart/form-data`)**:
> - Saat membuat laporan dengan foto: kirim `POST /api/reports` berformat `multipart/form-data`. File disimpan di `storage/app/public/reports/` dan dapat diakses melalui `http://localhost:8000/storage/<photo_path>`.
> - Saat memperbarui laporan dengan foto baru: kirim `POST /api/reports/{id}` berformat `multipart/form-data` dengan menyertakan field `_method=PUT` (kompatibel penuh dengan `FormData` Next.js). Foto lama otomatis dihapus dari storage setelah transaksi update berhasil.

#### Validasi `PUT /api/reports/{id}` (`UpdateReportRequest`)
- `refill_point_id`: opsional (`sometimes`, integer, `exists:refill_points,id`).
- `report_type`: wajib, sesuai enum `Report::TYPES`.
- `description`: wajib, string, maks `5000` karakter.
- `photo`: opsional, file gambar `jpg/jpeg/png/webp` maks 2 MB.

#### Validasi `PATCH /api/reports/{id}/status` (`UpdateReportStatusRequest` — Admin Only)
- `status`: wajib, salah satu dari `pending`, `in_progress`, `resolved`, `rejected`.
- `admin_note`: opsional/nullable, string, maks `3000` karakter.

Contoh Request:
```json
{
  "status": "in_progress",
  "admin_note": "Laporan sedang ditindaklanjuti oleh tim lapangan."
}
```

---

### C. Users API (Admin Only)

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| `GET` | `/api/users` | Admin (`auth:sanctum`, `admin`) | Daftar pengguna terdaftar dengan pagination, jumlah laporan (`reports_count`), dan pencarian |

Query Parameters `GET /api/users`:
- `search`: opsional, string (maks `150`) — mencari berdasarkan `name` atau `email`.
- `role`: opsional (`admin` atau `user`).
- `page`: opsional, integer (`min:1`, default `1`).
- `per_page`: opsional, integer (`min:1,max:100`, default `15`).

---

### D. Dashboard Statistics API (Admin Only)

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| `GET` | `/api/dashboard/stats` | Admin (`auth:sanctum`, `admin`) | Statistik agregat aktual dari database MySQL |

Contoh Response (`200 OK`):
```json
{
  "success": true,
  "message": "Statistik dashboard berhasil diambil",
  "data": {
    "total_refill_points": 12,
    "total_categories": 4,
    "total_users": 4,
    "total_reports": 5,
    "pending_reports": 1
  }
}
```

---

## 4. Panduan Pengujian (Automated & Postman / Thunder Client)

### A. Automated Testing (PHPUnit & Laravel Pint)

Seluruh skenario keamanan dan bisnis diuji secara otomatis di database terpisah `refillmap_test`:
- `tests/Feature/AuthApiTest.php` — registrasi, hashing password, pencegahan eskalasi `role=admin`, validasi password/email, login valid/tidak valid, logout mencabut token aktif saja, penolakan tanpa token & token palsu (`401`).
- `tests/Feature/ReportApiTest.php` — penolakan guest (`401`), pembuatan laporan (paksa `pending`), isolasi kepemilikan laporan & pencegahan IDOR (`403`), larangan edit/hapus laporan non-`pending` (`403`), pembaruan status oleh admin vs penolakan user (`403`), upload foto valid + penggantian foto `_method=PUT` + pembersihan storage + penolakan PDF/ukuran > 2 MB/injeksi path (`422`).
- `tests/Feature/UserAndDashboardApiTest.php` — proteksi `GET /api/users` dan `GET /api/dashboard/stats` (`401` guest, `403` user), pagination & search user tanpa kebocoran field sensitif, dan akurasi perhitungan statistik MySQL.

Jalankan perintah berikut di folder `backend/`:

```bash
php artisan test
./vendor/bin/pint --test
```

### B. Checklist Pengujian Manual via Postman / Thunder Client

Jalankan server backend terlebih dahulu:
```bash
cd backend
php artisan serve --host=127.0.0.1 --port=8000
```

Set base URL ke `http://localhost:8000/api` dan selalu sertakan header `Accept: application/json`.

1. **Register (`POST /register`)**
   - Kirim body JSON `{ "name": "Tester Baru", "email": "tester@refillmap.local", "password": "Password123!", "password_confirmation": "Password123!", "role": "admin" }`.
   - Pastikan status `201 Created`, `data.user.role` tetap `"user"` (bukan `"admin"`), tidak ada field `password`, dan `data.token` diterima.
2. **Login (`POST /login`)**
   - Uji login user (`naufal@refillmap.local` / `Password123!`) → `200 OK`, simpan `USER_TOKEN`.
   - Uji login admin (`admin@refillmap.local` / `Admin123!`) → `200 OK`, simpan `ADMIN_TOKEN`.
   - Uji password salah → `401 Unauthorized`.
3. **Endpoint Tanpa Autentikasi & Token Tidak Valid**
   - Panggil `GET /user` atau `GET /reports` tanpa header `Authorization` → `401 Unauthorized`.
   - Panggil `GET /user` dengan `Authorization: Bearer token-palsu` → `401 Unauthorized`.
4. **User Mengakses Endpoint Admin**
   - Gunakan `USER_TOKEN` untuk memanggil `GET /users`, `GET /dashboard/stats`, dan `PATCH /reports/1/status` → ketiganya wajib mengembalikan `403 Forbidden`.
5. **Upload Foto Valid & Tidak Valid (`POST /reports`)**
   - Gunakan `USER_TOKEN`, pilih body `form-data`: `refill_point_id=1`, `report_type=damaged_facility`, `description=Keran air bocor di sisi kiri`, dan lampirkan file `photo` JPG/PNG `< 2 MB` → `201 Created` (`data.status = "pending"`, `data.photo = "reports/..."`). Simpan `REPORT_ID`.
   - Ulangi dengan file `.pdf` atau gambar `> 2 MB` → `422 Unprocessable Entity` dengan `errors.photo`.
6. **User Mengakses / Mengubah Laporan Orang Lain (Uji IDOR)**
   - Login sebagai `syahrial@refillmap.local` (`Password123!`), gunakan tokennya untuk `GET /reports/{REPORT_ID}`, `PUT /reports/{REPORT_ID}`, dan `DELETE /reports/{REPORT_ID}` milik Naufal → semuanya wajib `403 Forbidden`.
7. **Admin Mengubah Status Laporan (`PATCH /reports/{id}/status`)**
   - Gunakan `ADMIN_TOKEN`, kirim JSON `{ "status": "in_progress", "admin_note": "Sedang dicek petugas." }` ke `PATCH /reports/{REPORT_ID}/status` → `200 OK`.
8. **User Mengubah / Menghapus Laporan Non-Pending**
   - Gunakan kembali `USER_TOKEN` (Naufal) untuk `PUT /reports/{REPORT_ID}` atau `DELETE /reports/{REPORT_ID}` yang kini sudah berstatus `in_progress` → wajib ditolak `403 Forbidden`.
9. **Dashboard Statistics & Daftar Pengguna**
   - Gunakan `ADMIN_TOKEN` pada `GET /dashboard/stats` → `200 OK` dengan angka aktual database.
   - Gunakan `ADMIN_TOKEN` pada `GET /users?search=naufal` → `200 OK` dengan pagination `meta` dan tanpa field `password`.
10. **Logout & Verifikasi Pencabutan Token (`POST /logout`)**
    - Gunakan `USER_TOKEN` pada `POST /logout` → `200 OK`.
    - Gunakan kembali `USER_TOKEN` yang sama pada `GET /user` → wajib ditolak `401 Unauthorized`.
