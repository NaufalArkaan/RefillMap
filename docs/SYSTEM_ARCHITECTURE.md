# RefillMap — System Architecture & Deployment Guide

Dokumen ini menjelaskan arsitektur sistem end-to-end **RefillMap**, alur komunikasi antar layer, model keamanan, serta panduan persiapan deployment produksi.

---

## 1. High-Level System Architecture

RefillMap menerapkan **decoupled full-stack architecture** di mana antarmuka web (**Next.js App Router**) dan layanan data (**Laravel 12 REST API**) berjalan terpisah dan berkomunikasi murni melalui JSON over HTTP(S) menggunakan Fetch API.

```mermaid
flowchart LR
    Browser["Browser (Desktop / Tablet / Mobile)"] --> NextJS["Frontend: Next.js 15 App Router\nReact 19 + TypeScript + Tailwind v4"]
    NextJS -->|"Fetch API + Bearer Token (JSON / multipart)"| Laravel["Backend: Laravel 12 RESTful API\nSanctum + Policies + FormRequests"]
    NextJS -->|"Leaflet / React-Leaflet"| OSM["OpenStreetMap Tile Server"]
    Laravel -->|"Eloquent ORM + Transactions"| MySQL["Database: MySQL 8.0\n(refillmap / refillmap_test)"]
    Laravel -->|"Public Disk"| Storage["Laravel Storage\nstorage/app/public -> public/storage"]
```

### Tanggung Jawab Tiap Layer

| Layer | Teknologi | Tanggung Jawab Utama |
|---|---|---|
| **Frontend** | Next.js 15, React 19, TypeScript, Tailwind CSS v4, Leaflet 1.9, React-Leaflet 5, Lucide React | Routing 17 halaman publik/user/admin, manajemen UI state (`loading`/`error`/`empty`/`success`), peta interaktif & coordinate picker (client-only dynamic import), autentikasi token sesi (`sessionStorage`), dan komunikasi async via `services/*`. |
| **Backend** | Laravel 12, PHP 8.3, Laravel Sanctum 4.5, Eloquent ORM | 22 endpoint RESTful API (`/api/*`), validasi Form Request, otorisasi peran (`EnsureUserIsAdmin`) & kepemilikan (`ReportPolicy`), transaksi database, manajemen file media, rate limiting, CORS ketat, dan exception renderer JSON terstandar. |
| **Database** | MySQL 8.0 (`utf8mb4_unicode_ci`) | Penyimpanan persisten `users`, `categories`, `refill_points`, `reports`, dan `personal_access_tokens` dengan Foreign Key `RESTRICT` pada penghapusan relasi aktif. |
| **Geospatial** | Leaflet + OpenStreetMap | Visualisasi marker dinamis dari koordinat `DECIMAL(10,7)` MySQL, popup ringkas ke detail lokasi, geolocation opsional atas permintaan user, fallback daftar bila tile gagal, dan `CoordinatePicker` drag/click untuk admin. |

---

## 2. Authentication, Security & Data Integrity Architecture

```mermaid
sequenceDiagram
    participant U as User / Browser
    participant FE as Next.js Frontend
    participant API as Laravel Sanctum API
    participant DB as MySQL 8.0

    U->>FE: Submit Login Form (/login)
    FE->>API: POST /api/login (email, password)
    API->>DB: Verify hashed password (bcrypt)
    API->>DB: Create Personal Access Token
    API-->>FE: 200 OK { user, token }
    FE->>FE: Store token in sessionStorage (AuthContext)
    FE->>API: Protected Request (Authorization: Bearer token)
    API->>API: auth:sanctum + admin middleware / ReportPolicy
    API->>DB: Scoped query / validated mutation
    API-->>FE: 200/201 JSON (or 401/403/404/409/422 JSON)
    Note over FE,API: Runtime 401 triggers global onUnauthorized session reset
    U->>FE: Click Logout
    FE->>API: POST /api/logout
    API->>DB: Delete current personal_access_token
    FE->>FE: Clear sessionStorage & AuthContext
```

### Mekanisme Keamanan Berlapis
1. **Defense in Depth:** `RouteGuard` frontend mencegah request unauthorized sebelum halaman terproteksi memanggil API, sementara backend tetap memverifikasi `auth:sanctum`, middleware `admin`, dan `ReportPolicy` di setiap request.
2. **Anti Privilege Escalation:** `User::$fillable` mengecualikan kolom `role`; `POST /api/register` memaksa `role = 'user'` di sisi server.
3. **Anti IDOR & Kebocoran Data:** User biasa hanya melihat laporannya sendiri (`WHERE user_id = auth()->id()`), tidak dapat melihat/mengubah/menghapus laporan orang lain (`403`), tidak dapat melapor lokasi nonaktif/belum terverifikasi (`422`), dan tidak dapat mengedit/menghapus laporan non-`pending` (`403`).
4. **Keamanan File Upload:** Unggahan gambar (`refill_points.image` & `reports.photo`) wajib berupa file gambar valid (`jpg/jpeg/png/webp`, maks 2 MB), menolak injeksi string path (`422`), membersihkan file yatim bila transaksi DB gagal, dan menghapus file lama setelah penggantian/penghapusan berhasil.
5. **Integritas Relasional:** FK `ON DELETE RESTRICT` + pengecekan transaksi mengembalikan `409 Conflict` saat mencoba menghapus kategori yang masih dipakai lokasi atau lokasi yang masih memiliki laporan.

---

## 3. Production Deployment Architecture & Checklist

> **Catatan:** Aplikasi telah lolos production build (`next build`) dan pengujian live pada localhost + MySQL 8.0, namun **belum dideploy ke server hosting publik** karena akses server/hosting eksternal tidak tersedia pada environment lokal ini. Gunakan checklist di bawah saat men-deploy ke VPS/Cloud/PaaS.

### A. Backend Laravel Production Setup
1. Gunakan template [`backend/.env.production.example`](../backend/.env.production.example) sebagai dasar `.env` server produksi:
   - `APP_ENV=production`
   - `APP_DEBUG=false`
   - `APP_URL=https://api.domain-anda.com`
   - `FRONTEND_URL=https://domain-anda.com`
   - `CORS_ALLOWED_ORIGINS=https://domain-anda.com` (jangan gunakan `*`)
   - Kredensial MySQL produksi yang kuat (jangan gunakan `root` kosong).
2. Jalankan perintah inisialisasi produksi:
   ```bash
   cd backend
   composer install --no-dev --optimize-autoloader
   php artisan key:generate --force
   php artisan migrate --force
   php artisan storage:link
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```
3. **Jangan menjalankan seeder akun demo** (`Admin123!`, `Password123!`) di server produksi; buat akun admin produksi secara khusus dengan sandi kuat.
4. Atur permission direktori (Linux server):
   ```bash
   chown -R www-data:www-data storage bootstrap/cache
   chmod -R 775 storage bootstrap/cache
   ```
5. Pastikan HTTPS aktif (TLS via Nginx/Caddy/Cloudflare) agar Bearer token terenkripsi dan Geolocation API browser berfungsi di perangkat mobile.

### B. Frontend Next.js Production Setup
1. Gunakan template [`frontend/.env.production.example`](../frontend/.env.production.example):
   ```env
   NEXT_PUBLIC_API_URL=https://api.domain-anda.com/api
   NEXT_PUBLIC_BACKEND_URL=https://api.domain-anda.com
   ```
2. Build dan jalankan:
   ```bash
   cd frontend
   npm ci
   npm run build
   npm run start
   ```
3. Rekomendasi lanjutan sebelum skala publik besar:
   - Upgrade `next` dari `15.3.4` ke rilis patch `15.5.x` terbaru (lihat hasil `npm audit` di [TESTING_REPORT.md](TESTING_REPORT.md)).
   - Ganti tile OSM standar di `BaseMap.tsx` ke penyedia tile ber-SLA bila trafik tinggi.
   - Pertimbangkan pola BFF cookie `HttpOnly` bila ingin memindahkan token dari `sessionStorage`.
