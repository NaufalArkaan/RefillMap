# RefillMap — Water Refill Station Directory

**RefillMap** adalah aplikasi web direktori titik isi ulang air minum (**Water Refill Station Directory**) berbasis peta interaktif yang membantu masyarakat menemukan stasiun isi ulang air minum terverifikasi di sekitar mereka, sekaligus melaporkan kondisi aktual fasilitas di lapangan.

Aplikasi dibangun dengan arsitektur terpisah antara **Next.js App Router** (frontend) dan **Laravel 12 RESTful API** (backend) yang mendukung **MySQL 8.0** (lokal) serta **PostgreSQL 18 + S3 Object Storage** (produksi).

### Live Deployment

| Layanan | URL / Platform |
|---|---|
| **Aplikasi Web (Frontend)** | [https://refillmap.studenthub.my.id](https://refillmap.studenthub.my.id) *(Vercel)* |
| **RESTful API (Backend)** | [https://refillmap-api.studenthub.my.id/api](https://refillmap-api.studenthub.my.id/api) *(Skalo Docker)* |
| **Postman Docs (Production)** | [https://documenter.getpostman.com/view/58869952/2sBYPzXBY6](https://documenter.getpostman.com/view/58869952/2sBYPzXBY6) |
| **Postman Docs (Local)** | [https://documenter.getpostman.com/view/58869952/2sBYPzXBTm](https://documenter.getpostman.com/view/58869952/2sBYPzXBTm) |
| **Database Produksi** | PostgreSQL `18` *(Skalo Managed Database)* |
| **Media Storage Produksi** | S3-Compatible Object Storage *(Skalo Object Storage)* |

---

## 1. Fitur Utama

### Pengunjung Publik (Guest)
- **Landing Page Editorial:** Ringkasan jumlah lokasi aktif & kategori secara langsung dari API, pencarian cepat, kartu rekomendasi, serta pratinjau peta interaktif.
- **Direktori Lokasi (`/explore`):** Pencarian real-time (debounced), filter kategori, dan pagination sisi server tanpa reload halaman.
- **Detail Lokasi (`/locations/[id]`):** Informasi lengkap kategori, alamat, jam operasional, fasilitas, salin koordinat, tautan arah Google Maps & OpenStreetMap, serta peta titik lokasi.
- **Peta Interaktif (`/map`):** Visualisasi seluruh titik aktif & terverifikasi berbasis **Leaflet + OpenStreetMap**, klik marker/daftar untuk membuka popup, fitur **Lokasi Saya** (opsional), dan fallback daftar bila tile gagal dimuat.

### Pengguna Terdaftar (User)
- **Autentikasi Sanctum:** Registrasi publik (role otomatis `user`), login, profil akun (`/profile`), dan logout dengan pencabutan token aktif.
- **Dasbor & Pelaporan Kondisi (`/dashboard`, `/reports/create`, `/my-reports`):** Mengirim laporan kondisi fasilitas (dengan opsi unggah foto hingga 2 MB), memantau status peninjauan (`pending`, `in_progress`, `resolved`, `rejected`) beserta catatan admin, serta mengubah/menghapus laporan selama masih berstatus `pending`.

### Administrator (Admin)
- **Dasbor Statistik (`/admin`):** Statistik aktual MySQL (total lokasi, kategori, pengguna, total laporan, laporan pending), sebaran lokasi per kategori, dan antrean laporan menunggu.
- **Manajemen Lokasi (`/admin/locations`):** CRUD penuh secara asynchronous, pemilihan koordinat via peta interaktif (`CoordinatePicker`), unggah/hapus foto, pengelolaan fasilitas, serta pengaturan status aktif & verifikasi.
- **Manajemen Kategori (`/admin/categories`):** CRUD kategori dengan proteksi relasi (`409 Conflict` bila masih dipakai lokasi).
- **Manajemen Laporan (`/admin/reports`):** Peninjauan semua laporan dengan filter status, jenis laporan, pencarian, serta pembaruan status dan catatan admin.
- **Direktori Pengguna (`/admin/users`):** Daftar pengguna dengan pencarian, filter peran, dan jumlah laporan.

---

## 2. Technology Stack

| Layer | Teknologi |
|---|---|
| **Frontend** | Next.js `15.5.31` (App Router), React `19.1`, TypeScript `5.8`, Tailwind CSS `4`, Fetch API, Leaflet `1.9`, React-Leaflet `5`, Lucide React |
| **Backend** | Laravel `12.x`, PHP `8.3` (`>= 8.2`), Laravel Sanctum `4.5`, Eloquent ORM, Flysystem S3 (`league/flysystem-aws-s3-v3`), Laravel Form Request & Policy |
| **Database** | MySQL `8.0+` (lokal / Laragon / phpMyAdmin) & PostgreSQL `18` (produksi / Skalo) |
| **Deployment & Media** | Vercel (Frontend), Skalo Docker + Apache (Backend), Skalo S3 Object Storage (Upload Gambar) |
| **Peta & Tile** | OpenStreetMap Tile Service |

---

## 3. System Architecture

```mermaid
flowchart LR
    Client["Browser (Mobile / Tablet / Desktop)"] --> FE["Frontend: Next.js 15 App Router\nTypeScript + Tailwind v4 + Leaflet"]
    FE -->|"REST JSON / multipart + Bearer Token"| BE["Backend: Laravel 12 REST API\nSanctum + RBAC + Policies"]
    FE -->|"Map Tiles"| OSM["OpenStreetMap"]
    BE -->|"Eloquent ORM"| DB["MySQL 8.0\n(refillmap)"]
    BE -->|"Public Disk"| Media["storage/app/public\n(/storage symlink)"]
```

Seluruh operasi CRUD berjalan secara asynchronous melalui Fetch API (`frontend/services/*`) tanpa mengakses database langsung dari frontend. Dokumentasi arsitektur & deployment lengkap tersedia pada [docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md).

---

## 4. Entity Relationship Diagram (ERD)

```mermaid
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

Semua Foreign Key menggunakan aturan `ON DELETE RESTRICT` & `ON UPDATE CASCADE` untuk mencegah penghapusan kategori/lokasi/pengguna yang masih memiliki relasi aktif. Spesifikasi ERD lengkap: [docs/RefillMap_ERD_API_Specification.md](docs/RefillMap_ERD_API_Specification.md).

---

## 5. Struktur Repository

```text
RefillMap/
├── Dockerfile                                      # Production Docker build untuk backend (Skalo)
├── backend/                                        # Laravel 12 RESTful API (MySQL/PostgreSQL 18 + Sanctum + S3)
├── frontend/                                       # Next.js 15 App Router (TypeScript + Tailwind + Leaflet)
├── docs/
│   ├── SYSTEM_SPECIFICATION.md                     # Spesifikasi inti sistem RefillMap
│   ├── RefillMap_ERD_API_Specification.md          # Kontrak ERD & RESTful API bersama
│   ├── API_DOCUMENTATION.md                        # Referensi terpadu 23 endpoint API
│   ├── postman/                                    # Koleksi Postman v2.1 & Environment (Local & Production)
│   ├── SYSTEM_ARCHITECTURE.md                      # Arsitektur sistem & panduan deployment produksi
│   ├── TESTING_REPORT.md                           # Laporan audit, E2E, keamanan & responsif QA
│   ├── BACKEND_AND_CORE_API.md                     # Dokumentasi detail Core API (Refill Points & Categories)
│   ├── AUTH_REPORTS_AND_ADMIN_API.md               # Dokumentasi detail Auth, Reports, Users & Stats
│   ├── FRONTEND_ARCHITECTURE.md                    # Dokumentasi struktur frontend & design system
│   ├── MAP_INTEGRATION.md                          # Dokumentasi integrasi Leaflet & CoordinatePicker
│   └── screenshots/                                # Screenshot hasil verifikasi aplikasi
└── README.md
```

---

## 6. Prasyarat Instalasi

- **PHP** `>= 8.2` (teruji PHP `8.3.37`) dengan ekstensi: `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `intl`, `json`, `curl`, `xml`, `zip`
- **Composer** `>= 2.x`
- **Node.js** `>= 22.18` (teruji `v24.21.0`) & **npm** `>= 10.x`
- **MySQL** `>= 8.0` (misalnya melalui Laragon / XAMPP / MySQL Server + phpMyAdmin)

---

## 7. Konfigurasi MySQL

Buat dua database MySQL (via phpMyAdmin atau MySQL CLI) — satu untuk aplikasi utama dan satu database terpisah untuk automated testing PHPUnit:

```sql
CREATE DATABASE IF NOT EXISTS refillmap CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS refillmap_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

---

## 8. Cara Menjalankan Backend (Laravel)

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8000
```

Server API aktif pada **`http://localhost:8000/api`**.  
> Seeder bersifat **idempotent** sehingga aman dijalankan ulang tanpa menduplikasi data akun, kategori, lokasi, maupun laporan.

---

## 9. Cara Menjalankan Frontend (Next.js)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Atau untuk menjalankan production build secara lokal:

```bash
cd frontend
npm run build
npm run start
```

Aplikasi web aktif pada **`http://localhost:3000`**.

---

## 10. Environment Variables

### Backend (`backend/.env` — lihat `backend/.env.example` & `backend/.env.production.example`)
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
FILESYSTEM_DISK=public
```

### Frontend (`frontend/.env.local` — lihat `frontend/.env.example` & `frontend/.env.production.example`)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

> **Keamanan:** File `.env` dan `.env.local` diabaikan oleh `.gitignore`. Jangan pernah menyimpan password atau secret produksi ke dalam repository.

---

## 11. Akun Pengujian (Local Development Only)

> **PERINGATAN:** Akun berikut dibuat oleh seeder khusus untuk **pengembangan lokal dan demonstrasi UAS**. Jangan pernah menggunakan kredensial ini pada environment produksi.

| Role | Nama | Email | Password |
|---|---|---|---|
| `admin` | Admin RefillMap | `admin@refillmap.local` | `Admin123!` |
| `user` | Naufal Pratama | `naufal@refillmap.local` | `Password123!` |
| `user` | Syahrial Ramadhan | `syahrial@refillmap.local` | `Password123!` |
| `user` | Farid Hidayat | `farid@refillmap.local` | `Password123!` |

---

## 12. Ringkasan API Documentation

- **Base URL (Production):** `https://refillmap-api.studenthub.my.id/api`
- **Base URL (Local):** `http://localhost:8000/api`
- **Dokumentasi Lengkap (23 Routes):** [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- **Postman Collection & Environments (Siap Impor):**
  - [RefillMap_API.postman_collection.json](docs/postman/RefillMap_API.postman_collection.json)
  - [RefillMap_Production.postman_environment.json](docs/postman/RefillMap_Production.postman_environment.json)
  - [RefillMap_Local.postman_environment.json](docs/postman/RefillMap_Local.postman_environment.json)

| Modul | Endpoint Utama | Akses |
|---|---|---|
| **Auth** | `POST /register`, `POST /login`, `POST /logout`, `GET /user`, `PUT /user` | Guest / Authenticated |
| **Refill Points** | `GET /refill-points`, `GET /refill-points/{id}`, `POST`, `PUT`, `DELETE` | Publik (`GET`) / Admin (`CUD`) |
| **Categories** | `GET /categories`, `GET /categories/{id}`, `POST`, `PUT`, `DELETE` | Publik (`GET`) / Admin (`CUD`) |
| **Reports** | `GET /reports`, `GET /reports/{id}`, `POST`, `PUT`, `DELETE`, `PATCH /reports/{id}/status` | User (milik sendiri) / Admin |
| **Users & Stats** | `GET /users`, `GET /dashboard/stats` | Admin Only |

---

## 13. Pengujian & Verifikasi Kualitas

```bash
# Backend: PHPUnit Feature & Unit Tests (menggunakan database terpisah refillmap_test)
cd backend
php artisan test
./vendor/bin/pint --test
php artisan route:list --path=api

# Frontend: TypeScript, ESLint, Unit Tests & Production Build
cd frontend
npx tsc --noEmit
npm run lint
npm test
npm run build
```

Hasil pengujian lengkap (44/44 PHPUnit tests, 19/19 Live E2E API & Security checks, 19/19 Chromium Browser & 6-Viewport Responsive QA) terdokumentasi di [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md).

---

## 14. Screenshot Aplikasi

| Landing Page (Desktop 1440×900) | Peta Interaktif Leaflet & Popup (1440×900) |
|---|---|
| ![Landing Page Desktop](docs/screenshots/landing-desktop.png) | ![Peta Interaktif Desktop](docs/screenshots/map-desktop.png) |

| Dasbor Administrator (1440×900) | Landing Mobile Responsif (375×812) |
|---|---|
| ![Dasbor Admin](docs/screenshots/admin-dashboard.png) | ![Landing Mobile](docs/screenshots/landing-mobile.png) |

| Buat Laporan + Pencarian Lokasi (Mobile 375×812) | Manajemen Lokasi Admin (Mobile 375×812) |
|---|---|
| ![Buat Laporan Mobile](docs/screenshots/user-create-report-mobile.png) | ![Admin Lokasi Mobile](docs/screenshots/admin-locations-mobile.png) |

---

## 15. Tim Pengembang

| No. | Nama | NIM | Role & Tanggung Jawab |
|---|---|---|---|
| 1 | **Muhammad Robi Ardita** | `202410370110002` | Backend Developer — Database, Migration, Seeder, Eloquent ORM, Core API Lokasi & Kategori |
| 2 | **Syahrial Nur Faturrahman** | `202410370110009` | Frontend Developer — Next.js App Router, UI/UX Design System, Dashboard & Reusable Components |
| 3 | **Ismail Dwi Muh. Anugerah** | `202410370110013` | Backend Developer — Laravel Sanctum Auth, RBAC/Policy, Reports, Users & Dashboard Statistics API |
| 4 | **Farid Al Farizi** | `202410370110017` | Geospatial Developer — Integrasi Leaflet, React-Leaflet, OpenStreetMap, Geolocation & Coordinate Picker |
| 5 | **Naufal Arkaan** | `202410370110020` | Project Lead, System Integration, Quality Assurance & Deployment Lead |
