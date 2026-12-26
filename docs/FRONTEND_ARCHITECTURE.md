# RefillMap — Dokumentasi Arsitektur Frontend & Design System

Dokumen ini menjelaskan struktur frontend **Next.js App Router** (`frontend/`), sistem desain visual RefillMap, layer layanan API, kontrak integrasi peta untuk tim geospasial, serta status integrasi dengan backend Laravel 12.

---

## 1. Struktur Folder

```text
frontend/
├── app/
│   ├── layout.tsx                 # Root layout, Google Fonts (Fraunces, Plus Jakarta Sans, JetBrains Mono), providers
│   ├── globals.css                # Tailwind v4 design tokens & Leaflet overrides
│   ├── not-found.tsx              # Halaman 404
│   ├── page.tsx                   # Landing page (/)
│   ├── explore/page.tsx           # Direktori lokasi dengan search, filter, pagination
│   ├── map/page.tsx               # Peta interaktif penuh dengan side list & toggle mobile
│   ├── locations/[id]/page.tsx    # Detail lokasi, fasilitas, koordinat, arah navigasi, peta
│   ├── login/page.tsx             # Autentikasi masuk
│   ├── register/page.tsx          # Registrasi akun pengguna baru
│   ├── dashboard/page.tsx         # Ringkasan akun pengguna & laporan terbaru
│   ├── my-reports/page.tsx        # Riwayat laporan user (edit/hapus saat pending)
│   ├── reports/create/page.tsx    # Form laporan kondisi lokasi (mendukung upload foto)
│   ├── profile/page.tsx           # Profil pengguna aktif
│   └── admin/
│       ├── page.tsx               # Dashboard statistik admin & sebaran kategori
│       ├── locations/page.tsx     # CRUD lokasi + CoordinatePicker peta interaktif
│       ├── categories/page.tsx    # CRUD kategori + jumlah lokasi
│       ├── reports/page.tsx       # Manajemen & pembaruan status laporan
│       └── users/page.tsx         # Direktori pengguna terdaftar
├── components/
│   ├── layout/                    # Navbar, Footer, RouteGuard, UserShell, AdminShell
│   ├── locations/                 # LocationCard
│   ├── map/                       # Kontrak & implementasi peta (RefillMapView, CoordinatePicker)
│   └── ui/                        # Button, Badge, Card, Input/Select/Textarea/Field, Modal, ConfirmDialog, Pagination, States, BrandMark
├── contexts/
│   ├── AuthContext.tsx            # State autentikasi Sanctum (sessionStorage)
│   └── ToastContext.tsx           # Notifikasi toast terpusat
├── hooks/
│   └── useDebounce.ts             # Debounce pencarian real-time
├── lib/
│   ├── constants.ts               # Label status/tipe laporan, fasilitas, pusat peta default
│   ├── token.ts                   # Helper penyimpanan token di sessionStorage
│   └── utils.ts                   # Formatter tanggal, koordinat, URL media, Google Maps/OSM
├── services/
│   ├── api.ts                     # Fetch API wrapper, Bearer header, Error class (422/401/403/404/409)
│   ├── auth.service.ts            # /register, /login, /logout, /user
│   ├── location.service.ts        # /refill-points (JSON & multipart/form-data)
│   ├── category.service.ts        # /categories
│   ├── report.service.ts          # /reports & PATCH /reports/{id}/status
│   ├── dashboard.service.ts       # /dashboard/stats
│   └── user.service.ts            # /users
└── types/
    └── index.ts                   # Interface TypeScript sesuai kontrak ERD & REST API
```

---

## 2. Design System RefillMap

### Palet Warna
- **Canvas**: `#F6F4EE` (warm linen)
- **Surface**: `#FFFFFF` dengan garis tepi tipis `#DEDAD0`
- **Muted Surface**: `#ECE9E0`
- **Primary (Deep Green)**: `#1B4332` (hover `#143326`)
- **Secondary (Soft Green)**: `#E7EFEA` dengan border `#C3D6CA`
- **Text**: `#1C1F1D` (primary), `#4F5652` (secondary), `#6C736E` (muted)
- **Semantic Accent** (digunakan seperlunya):
  - Water / Info: `#1D5B79`
  - Pending / Warning: `#A1520A`
  - Danger / Rejected: `#9E2A2B`

### Tipografi
- **Display / Judul**: `Fraunces` (editorial, hangat, berkarakter)
- **UI / Isi**: `Plus Jakarta Sans` (bersih, mudah dipindai)
- **Teknis / Koordinat / Slug**: `JetBrains Mono`

---

## 3. Panduan Koordinasi Tim

### A. Integrasi Peta (Agent 04 — Farid)
Seluruh halaman peta mengonsumsi dua komponen melalui kontrak `components/map/types.ts`:
- `RefillMapView` (`components/map/RefillMapView.tsx` + `RefillMapCanvas.tsx`)
- `CoordinatePicker` (`components/map/CoordinatePicker.tsx` + `CoordinatePickerCanvas.tsx`)

Implementasi awal sudah dilengkapi **Leaflet + OpenStreetMap** beserta tombol geolocation opsional, popup menuju `/locations/[id]`, dan fallback ketika tile peta gagal dimuat. Farid dapat mengembangkan clustering, custom marker kategori, atau geocoding Nominatim di dalam `components/map/` tanpa mengubah layout halaman lain.

### B. Integrasi Backend (Agent 01 Robi & Agent 03 Mail)
Konfigurasi environment variable pada `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

- **Endpoint aktif (Robi)**: `GET/POST/PUT/DELETE /api/refill-points`, `GET/POST/PUT/DELETE /api/categories` — sudah terintegrasi penuh sesuai format `{ success, message, data, meta }`.
- **Endpoint siap sambung (Mail)**: `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/user`, `GET/POST/PUT/DELETE /api/reports`, `PATCH /api/reports/{id}/status`, `GET /api/dashboard/stats`, `GET /api/users`. Jika endpoint tersebut belum aktif di backend, UI menampilkan pesan error jujur tanpa data dummy palsu.

---

## 4. Menjalankan Frontend Secara Lokal

```bash
cd frontend
npm install
npm run dev
```

Akses aplikasi di `http://localhost:3000`.

### Catatan Keamanan Token
Token Laravel Sanctum disimpan pada `sessionStorage` agar otomatis terhapus saat tab/sesi peramban ditutup dan selalu dibersihkan ketika pengguna melakukan logout. Untuk deployment produksi, direkomendasikan pola BFF dengan cookie `HttpOnly`.
