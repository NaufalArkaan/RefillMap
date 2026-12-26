# RefillMap --- ERD & RESTful API Specification

**Project:** UAS Pemrograman Web 2026/2027\
**Version:** 1.0\
**Frontend:** Next.js (App Router, TypeScript)\
**Backend:** Laravel RESTful API\
**Database:** MySQL\
**API Base URL (development):** `http://localhost:8000/api`

------------------------------------------------------------------------

## 1. Tujuan Dokumen

Dokumen ini menjadi acuan bersama untuk perancangan database dan kontrak
komunikasi API aplikasi **RefillMap**. Seluruh anggota tim dan AI coding
agent harus mengikuti struktur tabel, relasi, aturan bisnis, endpoint,
format request, serta format response yang ditetapkan di sini.

Perubahan terhadap nama tabel, nama kolom, endpoint, atau struktur JSON
harus disepakati terlebih dahulu oleh tim agar implementasi frontend dan
backend tetap konsisten.

## 2. Ruang Lingkup Sistem

RefillMap adalah direktori titik isi ulang air minum. Pengunjung dapat
mencari dan melihat lokasi melalui direktori maupun peta interaktif.
Pengguna yang telah login dapat mengirim laporan terkait kondisi lokasi.
Administrator mengelola lokasi, kategori, dan laporan.

### Role

-   **Guest:** melihat lokasi publik dan kategori.
-   **User:** seluruh hak Guest, ditambah membuat serta mengelola
    laporan miliknya sendiri.
-   **Admin:** mengelola lokasi, kategori, laporan, dan melihat
    statistik dashboard.

### Fitur inti

1.  Direktori titik isi ulang air minum.
2.  Pencarian, filter kategori, dan pagination.
3.  Detail lokasi.
4.  Peta interaktif menggunakan Leaflet dan OpenStreetMap.
5.  Registrasi, login, dan logout.
6.  Pelaporan kondisi lokasi.
7.  Dashboard dan pengelolaan data oleh admin.

Fitur rating, ulasan, favorit, transaksi, dan pengajuan lokasi oleh user
tidak termasuk ruang lingkup versi pertama.

------------------------------------------------------------------------

# 3. ERD --- Entity Relationship Diagram

## 3.1 Diagram ERD

``` mermaid
erDiagram
    USERS ||--o{ REPORTS : creates
    CATEGORIES ||--o{ REFILL_POINTS : classifies
    REFILL_POINTS ||--o{ REPORTS : receives

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        enum role
        timestamp created_at
        timestamp updated_at
    }

    CATEGORIES {
        bigint id PK
        varchar name UK
        varchar slug UK
        text description
        timestamp created_at
        timestamp updated_at
    }

    REFILL_POINTS {
        bigint id PK
        bigint category_id FK
        varchar name
        varchar slug UK
        text description
        text address
        decimal latitude
        decimal longitude
        varchar operating_hours
        json facilities
        varchar image
        boolean is_active
        boolean is_verified
        timestamp created_at
        timestamp updated_at
    }

    REPORTS {
        bigint id PK
        bigint user_id FK
        bigint refill_point_id FK
        enum report_type
        text description
        varchar photo
        enum status
        text admin_note
        timestamp created_at
        timestamp updated_at
    }
```

## 3.2 Ringkasan Relasi

  -----------------------------------------------------------------------
  Relasi                  Kardinalitas            Penjelasan
  ----------------------- ----------------------- -----------------------
  `users` → `reports`     One-to-Many             Satu user dapat membuat
                                                  banyak laporan.

  `categories` →          One-to-Many             Satu kategori dapat
  `refill_points`                                 memiliki banyak lokasi.

  `refill_points` →       One-to-Many             Satu lokasi dapat
  `reports`                                       menerima banyak
                                                  laporan.
  -----------------------------------------------------------------------

## 3.3 Detail Tabel

### A. `users`

Menyimpan akun pengguna dan administrator. Tabel ini juga dapat
menggunakan tabel bawaan Laravel untuk kebutuhan autentikasi, seperti
`personal_access_tokens` dari Laravel Sanctum.

  Kolom          Tipe MySQL             Constraint / Keterangan
  -------------- ---------------------- --------------------------------
  `id`           BIGINT UNSIGNED        Primary key, auto increment
  `name`         VARCHAR(100)           NOT NULL
  `email`        VARCHAR(150)           NOT NULL, UNIQUE
  `password`     VARCHAR(255)           NOT NULL, berisi password hash
  `role`         ENUM('admin','user')   NOT NULL, default `user`
  `created_at`   TIMESTAMP              Nullable
  `updated_at`   TIMESTAMP              Nullable

Aturan: - Registrasi publik selalu menghasilkan role `user`. - Role
`admin` hanya ditetapkan melalui seeder atau proses administratif yang
terlindungi. - Password harus di-hash menggunakan mekanisme Laravel. -
Email harus unik.

### B. `categories`

Menyimpan kategori titik isi ulang air minum.

  Kolom           Tipe MySQL        Constraint / Keterangan
  --------------- ----------------- -----------------------------
  `id`            BIGINT UNSIGNED   Primary key, auto increment
  `name`          VARCHAR(100)      NOT NULL, UNIQUE
  `slug`          VARCHAR(120)      NOT NULL, UNIQUE
  `description`   TEXT              Nullable
  `created_at`    TIMESTAMP         Nullable
  `updated_at`    TIMESTAMP         Nullable

Contoh kategori awal:

  Nama                        Slug
  --------------------------- -----------------------
  Public Water Refill         `public-water-refill`
  Commercial Refill Station   `commercial-refill`
  Campus Refill Station       `campus-refill`
  Community Refill Station    `community-refill`

### C. `refill_points`

Menyimpan informasi lokasi isi ulang air minum. Ini merupakan entitas
inti aplikasi.

  -----------------------------------------------------------------------
  Kolom                   Tipe MySQL              Constraint / Keterangan
  ----------------------- ----------------------- -----------------------
  `id`                    BIGINT UNSIGNED         Primary key, auto
                                                  increment

  `category_id`           BIGINT UNSIGNED         Foreign key ke
                                                  `categories.id`, NOT
                                                  NULL

  `name`                  VARCHAR(150)            NOT NULL

  `slug`                  VARCHAR(180)            NOT NULL, UNIQUE

  `description`           TEXT                    Nullable

  `address`               TEXT                    NOT NULL

  `latitude`              DECIMAL(10,7)           NOT NULL

  `longitude`             DECIMAL(10,7)           NOT NULL

  `operating_hours`       VARCHAR(150)            Nullable

  `facilities`            JSON                    Nullable

  `image`                 VARCHAR(255)            Nullable, path file

  `is_active`             BOOLEAN                 NOT NULL, default true

  `is_verified`           BOOLEAN                 NOT NULL, default false

  `created_at`            TIMESTAMP               Nullable

  `updated_at`            TIMESTAMP               Nullable
  -----------------------------------------------------------------------

Contoh nilai `facilities`:

``` json
[
  "Free Drinking Water",
  "Bottle Refill",
  "Public Access"
]
```

Aturan: - Latitude harus berada pada rentang -90 sampai 90. - Longitude
harus berada pada rentang -180 sampai 180. - `category_id` harus merujuk
kategori yang tersedia. - Lokasi baru secara default belum
terverifikasi. - Direktori publik hanya menampilkan lokasi dengan
`is_active = true` dan `is_verified = true`. - `image` menyimpan path
file, bukan data gambar binary.

### D. `reports`

Menyimpan laporan pengguna terkait kondisi atau keakuratan informasi
lokasi.

  -----------------------------------------------------------------------------------------------------
  Kolom                   Tipe MySQL                                            Constraint / Keterangan
  ----------------------- ----------------------------------------------------- -----------------------
  `id`                    BIGINT UNSIGNED                                       Primary key, auto
                                                                                increment

  `user_id`               BIGINT UNSIGNED                                       Foreign key ke
                                                                                `users.id`, NOT NULL

  `refill_point_id`       BIGINT UNSIGNED                                       Foreign key ke
                                                                                `refill_points.id`, NOT
                                                                                NULL

  `report_type`           ENUM                                                  NOT NULL

  `description`           TEXT                                                  NOT NULL

  `photo`                 VARCHAR(255)                                          Nullable, path file

  `status`                ENUM('pending','in_progress','resolved','rejected')   NOT NULL, default
                                                                                `pending`

  `admin_note`            TEXT                                                  Nullable

  `created_at`            TIMESTAMP                                             Nullable

  `updated_at`            TIMESTAMP                                             Nullable
  -----------------------------------------------------------------------------------------------------

Nilai `report_type` yang diperbolehkan:

-   `not_operating`
-   `damaged_facility`
-   `incorrect_information`
-   `unavailable_water`
-   `other`

Nilai `status`:

-   `pending`
-   `in_progress`
-   `resolved`
-   `rejected`

Aturan: - Laporan baru selalu berstatus `pending`. - User hanya dapat
mengubah atau menghapus laporan miliknya selama status masih
`pending`. - Hanya admin yang dapat mengubah status dan mengisi
`admin_note`. - Foto bersifat opsional dan diunggah menggunakan
`multipart/form-data`.

## 3.4 Aturan Foreign Key dan Penghapusan

Gunakan foreign key untuk menjaga integritas data.

  Foreign key                                      Aturan penghapusan yang disarankan
  ------------------------------------------------ ------------------------------------
  `refill_points.category_id` → `categories.id`    `RESTRICT`
  `reports.user_id` → `users.id`                   `RESTRICT`
  `reports.refill_point_id` → `refill_points.id`   `RESTRICT`

Kategori tidak dapat dihapus jika masih digunakan lokasi. Lokasi tidak
dapat dihapus jika masih memiliki laporan. Penghapusan akun tidak boleh
menghilangkan riwayat laporan secara tidak sengaja.

------------------------------------------------------------------------

# 4. Business Rules

  -----------------------------------------------------------------------
  No.                                 Aturan
  ----------------------------------- -----------------------------------
  1                                   Guest dapat melihat direktori
                                      lokasi publik tanpa login.

  2                                   Direktori publik hanya menampilkan
                                      lokasi aktif dan terverifikasi.

  3                                   Hanya admin yang dapat membuat,
                                      mengubah, dan menghapus lokasi.

  4                                   Hanya admin yang dapat mengelola
                                      kategori.

  5                                   User harus login untuk membuat
                                      laporan.

  6                                   User hanya dapat melihat dan
                                      mengelola laporan miliknya sendiri.

  7                                   Laporan baru otomatis memiliki
                                      status `pending`.

  8                                   User hanya dapat mengubah atau
                                      menghapus laporan berstatus
                                      `pending`.

  9                                   Hanya admin yang dapat mengubah
                                      status laporan dan menambahkan
                                      catatan admin.

  10                                  Lokasi tidak dapat dihapus selama
                                      masih memiliki laporan terkait.

  11                                  User yang mendaftar melalui
                                      endpoint publik tidak boleh
                                      menentukan role admin.

  12                                  Proteksi akses wajib diterapkan di
                                      backend, bukan hanya dengan
                                      menyembunyikan menu di frontend.
  -----------------------------------------------------------------------

Untuk versi pertama, user tidak dapat mengusulkan atau menambahkan
lokasi baru. Penambahan lokasi dilakukan oleh admin.

------------------------------------------------------------------------

# 5. RESTful API Contract

## 5.1 Konvensi Umum

Base URL:

``` text
http://localhost:8000/api
```

Ketentuan: - Semua endpoint menggunakan prefix `/api`. - Format data
request dan response menggunakan JSON, kecuali upload file. - Gunakan
header `Accept: application/json`. - Request yang mengirim JSON
menggunakan `Content-Type: application/json`. - Endpoint terlindungi
menggunakan autentikasi Laravel Sanctum. - Endpoint admin harus
memeriksa role `admin`. - Semua daftar data utama mendukung
pagination. - Search dan filter diproses oleh backend Laravel.

## 5.2 Authentication API

  Method   Endpoint      Akses           Fungsi
  -------- ------------- --------------- -----------------------------
  POST     `/register`   Guest           Registrasi user
  POST     `/login`      Guest           Login
  POST     `/logout`     Authenticated   Logout dan mencabut token
  GET      `/user`       Authenticated   Mengambil profil user aktif

### Register

`POST /api/register`

Request:

``` json
{
  "name": "Naufal",
  "email": "naufal@example.com",
  "password": "Password123!",
  "password_confirmation": "Password123!"
}
```

Ketentuan: - `name` wajib diisi. - `email` wajib valid dan unik. -
`password` wajib memenuhi aturan kekuatan password. -
`password_confirmation` harus cocok. - Role ditetapkan backend sebagai
`user`.

### Login

`POST /api/login`

Request:

``` json
{
  "email": "naufal@example.com",
  "password": "Password123!"
}
```

Contoh response:

``` json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "user": {
      "id": 1,
      "name": "Naufal",
      "email": "naufal@example.com",
      "role": "user"
    },
    "token": "example-token"
  }
}
```

Token di atas hanya contoh. Backend harus menghasilkan token sebenarnya.

### Logout

`POST /api/logout`

Memerlukan autentikasi. Token yang sedang digunakan harus dicabut.

## 5.3 Refill Points API

  Method   Endpoint                Akses    Fungsi
  -------- ----------------------- -------- --------------------
  GET      `/refill-points`        Publik   Daftar lokasi
  GET      `/refill-points/{id}`   Publik   Detail lokasi
  POST     `/refill-points`        Admin    Membuat lokasi
  PUT      `/refill-points/{id}`   Admin    Memperbarui lokasi
  DELETE   `/refill-points/{id}`   Admin    Menghapus lokasi

### Create Refill Point

`POST /api/refill-points`

Contoh request:

``` json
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
  ]
}
```

Ketentuan: - `category_id`, `name`, `address`, `latitude`, dan
`longitude` wajib valid. - Slug dibuat otomatis oleh backend. -
`is_verified` secara default `false`. - Perubahan status verifikasi
hanya dapat dilakukan admin melalui proses pengelolaan lokasi.

### Update Refill Point

`PUT /api/refill-points/{id}`

Menggunakan field yang sama dengan pembuatan lokasi, dengan validasi
sesuai kebutuhan update.

### Delete Refill Point

`DELETE /api/refill-points/{id}`

Jika lokasi masih memiliki laporan, backend harus menolak penghapusan
dan mengembalikan response error yang sesuai.

### Query Parameters

  Parameter       Fungsi                         Akses
  --------------- ------------------------------ --------
  `search`        Cari nama atau alamat lokasi   Publik
  `category_id`   Filter berdasarkan kategori    Publik
  `page`          Nomor halaman                  Publik
  `per_page`      Jumlah data per halaman        Publik
  `is_active`     Filter status operasional      Admin
  `is_verified`   Filter status verifikasi       Admin

Contoh request:

``` http
GET /api/refill-points?search=taman
GET /api/refill-points?category_id=1
GET /api/refill-points?page=1&per_page=10
GET /api/refill-points?search=taman&category_id=1&page=1
```

Guest hanya boleh memperoleh data lokasi aktif dan terverifikasi. Filter
admin tidak boleh digunakan untuk melewati pembatasan data publik.

## 5.4 Categories API

  Method   Endpoint             Akses    Fungsi
  -------- -------------------- -------- ----------------------
  GET      `/categories`        Publik   Daftar kategori
  GET      `/categories/{id}`   Publik   Detail kategori
  POST     `/categories`        Admin    Membuat kategori
  PUT      `/categories/{id}`   Admin    Memperbarui kategori
  DELETE   `/categories/{id}`   Admin    Menghapus kategori

### Create Category

`POST /api/categories`

Request:

``` json
{
  "name": "Campus Refill Station",
  "description": "Tempat isi ulang air minum di lingkungan kampus"
}
```

Slug dibuat otomatis oleh backend dan harus unik.

Kategori yang masih digunakan oleh refill point tidak boleh dihapus.

## 5.5 Reports API

  ------------------------------------------------------------------------------
  Method            Endpoint                 Akses             Fungsi
  ----------------- ------------------------ ----------------- -----------------
  GET               `/reports`               Authenticated     Daftar laporan
                                                               sesuai role

  GET               `/reports/{id}`          Authenticated     Detail laporan
                                                               sesuai hak akses

  POST              `/reports`               User              Membuat laporan

  PUT               `/reports/{id}`          Pemilik, pending  Mengubah laporan
                                                               sendiri

  DELETE            `/reports/{id}`          Pemilik, pending  Menghapus laporan
                                                               sendiri

  PATCH             `/reports/{id}/status`   Admin             Mengubah status
                                                               laporan
  ------------------------------------------------------------------------------

### Create Report

`POST /api/reports`

Request JSON tanpa foto:

``` json
{
  "refill_point_id": 1,
  "report_type": "damaged_facility",
  "description": "Keran air pada lokasi tersebut mengalami kerusakan."
}
```

Jika menyertakan foto, gunakan `multipart/form-data` dengan field: -
`refill_point_id` - `report_type` - `description` - `photo` (opsional)

### Update Report Status

`PATCH /api/reports/{id}/status`

Khusus admin.

Request:

``` json
{
  "status": "in_progress",
  "admin_note": "Laporan sedang ditindaklanjuti."
}
```

GET `/reports` harus menerapkan pembatasan data: - User hanya
mendapatkan laporan miliknya. - Admin dapat melihat seluruh laporan. -
Daftar laporan mendukung pagination dan dapat ditambahkan filter status.

## 5.6 Dashboard API

  Method   Endpoint             Akses   Fungsi
  -------- -------------------- ------- ---------------------
  GET      `/dashboard/stats`   Admin   Statistik dashboard

Contoh response:

``` json
{
  "success": true,
  "message": "Dashboard statistics retrieved",
  "data": {
    "total_refill_points": 25,
    "total_categories": 4,
    "total_users": 100,
    "total_reports": 15,
    "pending_reports": 5
  }
}
```

Semua angka harus dihitung dari database, bukan hardcoded di frontend.

## 5.7 Users API --- Endpoint Tambahan Admin

  -----------------------------------------------------------------------
  Method            Endpoint          Akses             Fungsi
  ----------------- ----------------- ----------------- -----------------
  GET               `/users`          Admin             Daftar pengguna
                                                        dengan pagination
                                                        dan pencarian

  -----------------------------------------------------------------------

Endpoint ini digunakan untuk halaman informasi pengguna di dashboard
admin. Fitur pengelolaan akun yang lebih kompleks belum termasuk ruang
lingkup versi pertama.

------------------------------------------------------------------------

# 6. Standar HTTP Status Code

  Status                      Penggunaan
  --------------------------- -----------------------------------------------
  200 OK                      Request berhasil
  201 Created                 Resource berhasil dibuat
  204 No Content              Resource berhasil dihapus tanpa response body
  401 Unauthorized            Belum login atau token tidak valid
  403 Forbidden               Tidak memiliki izin
  404 Not Found               Resource tidak ditemukan
  422 Unprocessable Entity    Validasi request gagal
  500 Internal Server Error   Kesalahan server yang tidak terduga

Gunakan status code sesuai kondisi. Jangan mengembalikan `200` untuk
seluruh kondisi error.

# 7. Standar JSON Response

## 7.1 Success Response

``` json
{
  "success": true,
  "message": "Data berhasil diambil",
  "data": {}
}
```

## 7.2 Paginated Response

``` json
{
  "success": true,
  "message": "Data lokasi berhasil diambil",
  "data": [],
  "meta": {
    "current_page": 1,
    "per_page": 10,
    "total": 25,
    "last_page": 3
  }
}
```

## 7.3 Validation Error

HTTP `422`:

``` json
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

## 7.4 Unauthorized

HTTP `401`:

``` json
{
  "success": false,
  "message": "Anda harus login terlebih dahulu"
}
```

## 7.5 Forbidden

HTTP `403`:

``` json
{
  "success": false,
  "message": "Anda tidak memiliki akses"
}
```

Format response harus konsisten di seluruh endpoint. Untuk response
`204`, tidak perlu mengirim JSON body.

------------------------------------------------------------------------

# 8. Frontend Page-to-API Mapping

  Halaman Next.js       Endpoint yang digunakan
  --------------------- --------------------------------------------------------
  `/`                   GET `/refill-points`, GET `/categories`
  `/explore`            GET `/refill-points` dengan search, filter, pagination
  `/map`                GET `/refill-points`
  `/locations/[id]`     GET `/refill-points/{id}`
  `/login`              POST `/login`
  `/register`           POST `/register`
  `/dashboard`          GET `/user`, GET `/reports`
  `/my-reports`         GET `/reports`
  `/reports/create`     GET `/refill-points`, POST `/reports`
  `/profile`            GET `/user`
  `/admin`              GET `/dashboard/stats`
  `/admin/locations`    GET, POST, PUT, DELETE `/refill-points`
  `/admin/categories`   GET, POST, PUT, DELETE `/categories`
  `/admin/reports`      GET `/reports`, PATCH `/reports/{id}/status`
  `/admin/users`        GET `/users`

Semua operasi CRUD utama di frontend wajib menggunakan Fetch API secara
asynchronous dan memperbarui tampilan tanpa full-page reload.

------------------------------------------------------------------------

# 9. Integrasi Peta

Teknologi: - Leaflet. - React-Leaflet. - OpenStreetMap tile service.

Alur data:

1.  Next.js meminta data lokasi ke Laravel API.
2.  Laravel hanya mengirim lokasi yang boleh dilihat oleh role peminta.
3.  Frontend membaca latitude dan longitude.
4.  React-Leaflet menampilkan marker pada koordinat tersebut.
5.  Marker dapat diklik untuk menampilkan ringkasan lokasi.
6.  Pengguna dapat membuka detail lokasi.

Untuk pemilihan koordinat oleh admin, peta dapat menyediakan interaksi
klik untuk mengisi field latitude dan longitude pada form.

Ketentuan: - Jangan hardcode marker sebagai pengganti data database. -
Tampilkan atribusi OpenStreetMap. - Tangani kegagalan pemuatan tile
dengan fallback. - Jangan mewajibkan izin geolocation browser. - Ikuti
kebijakan penggunaan tile dan layanan geocoding pihak ketiga.

------------------------------------------------------------------------

# 10. Authentication & Authorization Notes

Gunakan Laravel Sanctum dengan Personal Access Token untuk skema token
bearer yang digunakan pada API terpisah.

Alur dasar: 1. User login melalui Next.js. 2. Next.js mengirim
kredensial ke Laravel. 3. Laravel memverifikasi kredensial. 4. Laravel
menerbitkan token. 5. Frontend menyertakan token pada request
terlindungi. 6. Laravel memverifikasi token dan otorisasi role. 7.
Logout mencabut token.

Header request terlindungi:

``` http
Accept: application/json
Authorization: Bearer YOUR_TOKEN
```

Catatan keamanan: - Jangan menyimpan password dalam browser. - Hindari
menyimpan token jangka panjang di `localStorage` tanpa mitigasi XSS. -
Untuk pendekatan yang lebih aman, pertimbangkan session/cookie
`HttpOnly` melalui backend-for-frontend. - Jika menggunakan bearer token
langsung dari browser untuk kebutuhan UAS, dokumentasikan trade-off
keamanan dan batasi masa berlaku token. - CORS harus dikonfigurasi hanya
untuk origin frontend yang diperlukan. - Jangan pernah mempercayai role
yang dikirim oleh frontend.

------------------------------------------------------------------------

# 11. Aturan Implementasi untuk AI Coding Agent

AI coding agent yang mengerjakan RefillMap wajib mengikuti ketentuan
berikut:

1.  Gunakan dokumen ini sebagai acuan database dan API.
2.  Jangan mengganti nama tabel, kolom, endpoint, atau field response
    tanpa persetujuan tim.
3.  Jangan membuat tabel tambahan tanpa alasan kebutuhan sistem yang
    jelas dan persetujuan project lead.
4.  Seluruh data utama harus berasal dari MySQL melalui Laravel API.
5.  Jangan mengganti Fetch API dengan pendekatan lain untuk operasi CRUD
    utama.
6.  Terapkan validasi di backend, bukan hanya frontend.
7.  Terapkan authorization pada setiap endpoint yang terlindungi.
8.  Pastikan user tidak dapat mengakses atau mengubah laporan pengguna
    lain.
9.  Pastikan data publik hanya menampilkan lokasi aktif dan
    terverifikasi.
10. Implementasikan search, filter, dan pagination di backend.
11. Gunakan response JSON yang konsisten.
12. Tangani loading, error, empty, dan success state di frontend.
13. Jangan mengklaim fitur selesai sebelum implementasi dan pengujian
    dilakukan.
14. Jangan mengubah kode yang sudah berfungsi tanpa memahami dampaknya.
15. Jika spesifikasi belum menjelaskan suatu keputusan, dokumentasikan
    asumsi dan minta persetujuan sebelum membuat perubahan arsitektur
    yang berdampak besar.

------------------------------------------------------------------------

# 12. Acceptance Checklist

-   [ ] Migration empat tabel utama berhasil.
-   [ ] Foreign key dan relasi Eloquent berjalan.
-   [ ] Seeder menghasilkan data awal yang saling berelasi.
-   [ ] Register, login, dan logout berfungsi.
-   [ ] Role admin dan user diterapkan di backend.
-   [ ] Direktori publik hanya menampilkan lokasi aktif dan
    terverifikasi.
-   [ ] Admin dapat melakukan CRUD refill points.
-   [ ] Admin dapat melakukan CRUD categories.
-   [ ] User dapat membuat laporan.
-   [ ] User hanya dapat mengelola laporan miliknya yang masih pending.
-   [ ] Admin dapat memperbarui status laporan.
-   [ ] Search, filter, dan pagination diproses oleh backend.
-   [ ] HTTP status code sesuai kondisi.
-   [ ] Validation error mengembalikan HTTP 422.
-   [ ] Format response API konsisten.
-   [ ] Peta menampilkan marker berdasarkan data API.
-   [ ] Frontend menggunakan Fetch API untuk CRUD utama.
-   [ ] CRUD berjalan tanpa full-page reload.
-   [ ] Loading, error, empty, dan success state tersedia.
-   [ ] Endpoint terlindungi dari akses tanpa izin.
-   [ ] README dan dokumentasi API diperbarui.

------------------------------------------------------------------------

## 13. Catatan Perubahan Spesifikasi

Dokumen ini merupakan kontrak teknis awal RefillMap versi 1.0. Setiap
perubahan harus dicatat agar seluruh anggota dan AI coding agent
menggunakan acuan yang sama.

  -----------------------------------------------------------------------
  Versi                               Perubahan
  ----------------------------------- -----------------------------------
  1.0                                 Rancangan ERD, business rules,
                                      RESTful API, dan standar response
                                      awal

  -----------------------------------------------------------------------

**Dokumen ini menjadi acuan bersama untuk implementasi database, backend
Laravel, dan integrasi frontend Next.js RefillMap.**
