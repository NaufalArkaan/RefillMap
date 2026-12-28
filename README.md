# RefillMap

Aplikasi web direktori titik isi ulang air minum (**Water Refill Station Directory**) berbasis peta interaktif dengan arsitektur terpisah antara **Laravel 12 RESTful API** (backend) dan **Next.js App Router** (frontend).

---

## Struktur Repository

```text
RefillMap/
├── backend/                                        # Laravel 12.x RESTful API (MySQL + Sanctum)
├── frontend/                                       # Next.js 15 App Router (TypeScript + Tailwind + Leaflet)
├── docs/                                           # Dokumentasi teknis arsitektur & REST API
│   ├── BACKEND_AND_CORE_API.md
│   ├── AUTH_REPORTS_AND_ADMIN_API.md
│   └── FRONTEND_ARCHITECTURE.md
├── RefillMap — System Core Specification & Master Prompt.md
├── RefillMap_ERD_API_Specification.md
└── README.md
```

---

## Prasyarat Sistem (Backend)

- **PHP** `>= 8.2` (teruji pada PHP `8.3.33`) dengan ekstensi: `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `intl`, `json`, `curl`, `xml`, `zip`
- **Composer** `>= 2.x` (teruji pada Composer `2.10.3`)
- **MySQL** `>= 8.0` (teruji pada MySQL `8.0.30` via Laragon; dapat dikelola dengan phpMyAdmin)
- **Framework**: Laravel `12.x` (`laravel/framework v12.78.0`) + Laravel Sanctum `^4.5`

---

## Instalasi & Setup Backend

1. **Masuk ke direktori backend dan instal dependency:**

   ```bash
   cd backend
   composer install
   ```

2. **Salin file environment dan generate application key:**

   ```bash
   cp .env.example .env
   php artisan key:generate
   ```

3. **Buat database MySQL** (melalui phpMyAdmin atau MySQL CLI):

   ```sql
   CREATE DATABASE IF NOT EXISTS refillmap CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE DATABASE IF NOT EXISTS refillmap_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

4. **Konfigurasi `.env`** (sesuaikan kredensial MySQL lokal dan origin frontend):

   ```env
   APP_NAME=RefillMap
   APP_ENV=local
   APP_DEBUG=true
   APP_URL=http://localhost:8000

   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=refillmap
   DB_USERNAME=root
   DB_PASSWORD=

   FRONTEND_URL=http://localhost:3000
   CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
   SANCTUM_TOKEN_EXPIRATION=1440
   ```

5. **Jalankan migration dan seeder:**

   ```bash
   php artisan migrate
   php artisan db:seed
   php artisan storage:link
   ```

   > Seeder bersifat **idempotent** sehingga aman dijalankan ulang tanpa menduplikasi data akun, kategori, lokasi demo, maupun laporan.

6. **Jalankan server backend:**

   ```bash
   php artisan serve --host=127.0.0.1 --port=8000
   ```

   API tersedia di `http://localhost:8000/api`.

---

## Akun Development & Pengujian

> **PERINGATAN:** Akun berikut khusus untuk **local development dan pengujian** saja. Jangan pernah menggunakan kredensial ini di environment produksi.

| Role | Nama | Email | Password |
|---|---|---|---|
| `admin` | Admin RefillMap | `admin@refillmap.local` | `Admin123!` |
| `user` | Naufal Pratama | `naufal@refillmap.local` | `Password123!` |
| `user` | Syahrial Ramadhan | `syahrial@refillmap.local` | `Password123!` |
| `user` | Farid Hidayat | `farid@refillmap.local` | `Password123!` |

Data lokasi hasil seeder ditandai dengan label `[Data Demo Pengujian]` dan bukan lokasi lapangan nyata yang telah diverifikasi.

---

## Menjalankan Automated Testing & Code Quality

Automated testing dikonfigurasi di `backend/phpunit.xml` agar **selalu menggunakan database terpisah `refillmap_test`** (`force="true"`), sehingga data development di `refillmap` tidak pernah terhapus saat pengujian berjalan.

```bash
cd backend

# Jalankan seluruh PHPUnit Feature & Unit tests
php artisan test

# Periksa standar formatting kode (Laravel Pint)
./vendor/bin/pint --test

# Periksa status migration dan daftar route API
php artisan migrate:status
php artisan route:list --path=api
```

---

## Dokumentasi Lanjutan

- [Dokumentasi Backend & Core API](docs/BACKEND_AND_CORE_API.md) — detail arsitektur, skema database, spesifikasi request/response Core API (`Refill Points` & `Categories`), query parameter, dan error handling.
- [Dokumentasi Autentikasi, Otorisasi, Pelaporan, Pengguna & Dashboard API](docs/AUTH_REPORTS_AND_ADMIN_API.md) — spesifikasi endpoint `Auth`, `Reports` (termasuk upload foto & `ReportPolicy`), `Users`, `Dashboard Stats`, serta checklist pengujian Postman / Thunder Client.
- [Dokumentasi Arsitektur Frontend & Design System](docs/FRONTEND_ARCHITECTURE.md) — struktur Next.js App Router, design system, service layer API, dan integrasi peta Leaflet.
- [Dokumentasi Integrasi Peta](docs/MAP_INTEGRATION.md) — komponen Leaflet/React-Leaflet, pemilih koordinat admin, geolocation, fallback, dan hasil pengujian.
- [RefillMap — ERD & RESTful API Specification](RefillMap_ERD_API_Specification.md) — kontrak ERD dan API utama seluruh aplikasi.
- [RefillMap — System Core Specification](RefillMap%20—%20System%20Core%20Specification%20%26%20Master%20Prompt.md) — spesifikasi menyeluruh sistem RefillMap.
