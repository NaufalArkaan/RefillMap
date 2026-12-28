# REFILLMAP
## System Core Specification & Master Prompt

**Project:** UAS Pemrograman Web 2026/2027  
**Project Type:** Web-Based Application  
**Domain:** Water Refill Station Directory  
**Development Approach:** AI-Assisted / Vibe Coding  
**Version:** 1.0

---

# 1. PROJECT OVERVIEW

## 1.1 Project Identity

RefillMap adalah aplikasi web berbasis peta interaktif yang bertujuan membantu masyarakat menemukan lokasi tempat isi ulang air minum (water refill station) di sekitar mereka.

Aplikasi ini menyediakan direktori lokasi isi ulang air minum yang dilengkapi informasi mengenai alamat, kategori fasilitas, koordinat geografis, dan kondisi lokasi.

RefillMap juga menyediakan mekanisme pelaporan agar pengguna dapat melaporkan permasalahan pada lokasi tertentu, seperti tempat isi ulang yang sudah tidak beroperasi, fasilitas rusak, atau informasi lokasi yang tidak akurat.

Platform ini memiliki dua jenis pengguna utama, yaitu pengguna umum (User) dan administrator (Admin).

## 1.2 Project Objectives

Tujuan pengembangan RefillMap:

1. Menyediakan direktori lokasi isi ulang air minum yang mudah diakses.
2. Membantu pengguna menemukan lokasi melalui peta interaktif.
3. Menyediakan informasi detail mengenai fasilitas setiap lokasi.
4. Memungkinkan pengguna memberikan laporan terkait kondisi lokasi.
5. Menyediakan dashboard administrator untuk mengelola data lokasi, kategori, dan laporan.
6. Mengimplementasikan arsitektur frontend dan backend yang berkomunikasi melalui RESTful API.

## 1.3 Target Users

**User**
- Masyarakat umum yang ingin menemukan lokasi isi ulang air minum.
- Pengguna yang ingin melihat informasi fasilitas.
- Pengguna yang ingin melaporkan permasalahan lokasi.

**Admin**
- Pengelola sistem.
- Bertanggung jawab mengelola lokasi refill station, kategori, dan laporan pengguna.

---

# 2. TECHNOLOGY STACK

Gunakan teknologi berikut sebagai stack utama. Jangan mengganti framework atau database tanpa persetujuan project lead.

## 2.1 Frontend

- Next.js dengan App Router.
- React.js.
- TypeScript.
- Tailwind CSS.
- Fetch API untuk komunikasi dengan backend.
- Leaflet untuk peta interaktif.
- React-Leaflet untuk integrasi peta dengan React.
- Lucide React untuk ikon.

## 2.2 Backend

- Laravel.
- PHP.
- Laravel RESTful API.
- Laravel Sanctum untuk autentikasi.
- Eloquent ORM.
- Laravel Migration dan Seeder.
- Laravel Form Request untuk validasi.

## 2.3 Database

- MySQL.
- phpMyAdmin sebagai antarmuka pengelolaan database.
- Relasi menggunakan foreign key.

## 2.4 External Services

- OpenStreetMap sebagai penyedia tile peta.
- Nominatim dapat digunakan sebagai layanan geocoding jika diperlukan.

Pastikan penggunaan layanan eksternal mengikuti kebijakan penggunaan masing-masing layanan, termasuk atribusi OpenStreetMap dan pembatasan permintaan Nominatim.

## 2.5 Development Tools

- Visual Studio Code atau Antigravity IDE.
- Git dan GitHub.
- Postman atau Thunder Client.
- Browser Developer Tools.

---

# 3. SYSTEM ARCHITECTURE

Gunakan arsitektur frontend dan backend yang terpisah.

### Frontend Architecture

Next.js bertanggung jawab atas:

- Rendering antarmuka pengguna.
- Routing halaman.
- Pengelolaan state antarmuka.
- Form dan validasi dasar.
- Pengiriman HTTP request menggunakan Fetch API.
- Pengolahan JSON response.
- Visualisasi peta dan marker.
- Loading, error, empty, dan success state.

### Backend Architecture

Laravel bertanggung jawab atas:

- RESTful API.
- Autentikasi dan otorisasi.
- Validasi data.
- Pengelolaan database.
- Business logic.
- CRUD seluruh entitas.
- Pengelolaan laporan pengguna.
- Pagination, pencarian, dan filtering.

### Communication Flow

Frontend mengirimkan HTTP request kepada Laravel API. Laravel memproses request, berinteraksi dengan MySQL, kemudian mengembalikan respons dalam format JSON.

Seluruh operasi CRUD utama wajib menggunakan Fetch API secara asynchronous dan tidak melakukan full-page reload.

**Important:** Frontend tidak boleh mengakses database secara langsung. Semua pengelolaan data harus melewati Laravel RESTful API.

---

# 4. SYSTEM ROLES & AUTHORIZATION

Sistem memiliki dua role utama.

## 4.1 User

Hak akses:

- Melihat halaman utama.
- Melihat daftar lokasi refill station.
- Mencari dan memfilter lokasi.
- Melihat detail lokasi.
- Melihat lokasi melalui peta.
- Melakukan registrasi dan login.
- Membuat laporan kondisi lokasi.
- Melihat riwayat laporan miliknya.
- Mengubah atau menghapus laporan miliknya selama status masih pending.
- Mengelola profil sendiri.

## 4.2 Admin

Hak akses:

- Login ke dashboard administrator.
- Melihat statistik aplikasi.
- Melihat seluruh lokasi refill station.
- Menambah lokasi baru.
- Mengubah informasi lokasi.
- Menghapus lokasi.
- Mengelola kategori lokasi.
- Melihat seluruh laporan pengguna.
- Mengubah status laporan.
- Melihat informasi pengguna.

Admin memiliki akses pengelolaan sistem, sedangkan user hanya memiliki akses sesuai kepemilikannya.

Seluruh pembatasan harus diterapkan di backend menggunakan middleware, policy, atau mekanisme otorisasi Laravel. Jangan hanya menyembunyikan tombol pada frontend.

---

# 5. CORE SYSTEM FEATURES

## 5.1 Public Landing Page

Halaman utama merupakan pintu masuk aplikasi.

Komponen:

- Navbar.
- Hero section.
- Search lokasi.
- Ringkasan jumlah lokasi.
- Rekomendasi lokasi refill station.
- Preview peta.
- Informasi manfaat RefillMap.
- Footer.

Pengguna tidak harus login untuk melihat direktori lokasi.

## 5.2 Refill Station Directory

Fitur utama aplikasi.

Pengguna dapat melihat seluruh lokasi refill station yang sudah diverifikasi dan berstatus aktif.

Informasi lokasi minimal:

- Nama lokasi.
- Kategori.
- Alamat.
- Deskripsi.
- Latitude.
- Longitude.
- Jam operasional (opsional).
- Informasi fasilitas.
- Status aktif.
- Status verifikasi.

Fitur:

- Search berdasarkan nama lokasi.
- Filter berdasarkan kategori.
- Filter berdasarkan status.
- Pagination.
- Detail lokasi.

## 5.3 Interactive Map

Peta merupakan fitur pembeda utama RefillMap.

Gunakan Leaflet dan OpenStreetMap.

Fitur:

- Menampilkan marker seluruh lokasi aktif dan terverifikasi.
- Marker dapat diklik.
- Menampilkan informasi singkat lokasi melalui popup.
- Mengarahkan pengguna ke halaman detail lokasi.
- Menampilkan posisi pengguna apabila pengguna memberikan izin geolocation browser.
- Menampilkan lokasi berdasarkan koordinat latitude dan longitude.

Apabila layanan peta gagal dimuat, tampilkan pesan fallback dan tetap sediakan daftar lokasi dalam bentuk list.

Jangan mengharuskan pengguna memberikan izin lokasi untuk menggunakan aplikasi.

## 5.4 User Authentication

Implementasikan:

- Register.
- Login.
- Logout.
- Authentication state.
- Protected routes.
- Role-based authorization.

Gunakan Laravel Sanctum dengan mekanisme autentikasi token untuk komunikasi frontend dan backend yang terpisah.

Token harus dikelola secara aman. Jangan menyimpan password dalam penyimpanan browser. Gunakan mekanisme penyimpanan token yang dibatasi masa hidup sesi dan lakukan penghapusan token ketika logout.

## 5.5 Report System

Pengguna yang sudah login dapat membuat laporan terhadap lokasi refill station.

Jenis laporan:

- Lokasi sudah tidak beroperasi.
- Fasilitas rusak.
- Informasi lokasi tidak akurat.
- Tempat isi ulang tidak tersedia.
- Permasalahan lainnya.

Data laporan:

- Lokasi yang dilaporkan.
- Jenis laporan.
- Deskripsi.
- Foto pendukung (opsional).
- Status laporan.
- Waktu pembuatan.

Status laporan:

- Pending.
- In Progress.
- Resolved.
- Rejected.

User dapat melihat riwayat laporan miliknya.

Admin dapat melihat semua laporan dan memperbarui statusnya.

## 5.6 Admin Dashboard

Dashboard administrator digunakan untuk mengelola seluruh data sistem.

Komponen dashboard:

- Total lokasi refill station.
- Total kategori.
- Total pengguna.
- Total laporan.
- Jumlah laporan pending.
- Daftar laporan terbaru.
- Ringkasan lokasi terbaru.

Dashboard harus menggunakan data aktual dari Laravel API, bukan angka statis atau dummy yang ditulis langsung pada frontend.

## 5.7 Location Management

Admin dapat melakukan CRUD lokasi refill station.

Fitur:

- Tambah lokasi.
- Edit lokasi.
- Hapus lokasi.
- Menentukan kategori.
- Mengisi alamat.
- Mengisi latitude dan longitude.
- Memilih koordinat melalui peta.
- Mengatur status lokasi.
- Mengatur status verifikasi.

## 5.8 Category Management

Admin dapat melakukan CRUD kategori lokasi.

Contoh kategori awal:

- Public Water Refill.
- Commercial Refill Station.
- Campus Refill Station.
- Community Refill Station.

Kategori dapat dikembangkan sesuai kebutuhan.

---

# 6. DATABASE DESIGN

Gunakan MySQL dengan minimal empat tabel utama.

## 6.1 Users

Menyimpan informasi pengguna.

Kolom:

- id
- name
- email
- password
- role (admin/user)
- created_at
- updated_at

## 6.2 Categories

Menyimpan kategori refill station.

Kolom:

- id
- name
- slug
- description
- created_at
- updated_at

## 6.3 Refill Points

Menyimpan informasi lokasi isi ulang air minum.

Kolom:

- id
- category_id
- name
- slug
- description
- address
- latitude
- longitude
- operating_hours (nullable)
- facilities (nullable)
- image (nullable)
- is_active
- is_verified
- created_at
- updated_at

## 6.4 Reports

Menyimpan laporan pengguna mengenai lokasi refill station.

Kolom:

- id
- user_id
- refill_point_id
- report_type
- description
- photo (nullable)
- status
- admin_note (nullable)
- created_at
- updated_at

## 6.5 Database Relationships

Relasi wajib:

- Categories memiliki banyak Refill Points.
- Refill Points dimiliki oleh satu Category.
- Users memiliki banyak Reports.
- Reports dimiliki oleh satu User.
- Refill Points memiliki banyak Reports.
- Reports merujuk pada satu Refill Point.

Gunakan foreign key dan aturan penghapusan data yang sesuai.

Jangan menghapus pengguna yang masih memiliki data laporan secara sembarangan. Pertimbangkan penggunaan restrict atau mekanisme soft delete sesuai kebutuhan.

## 6.6 Seeder

Buat seeder untuk:

- Akun administrator.
- Beberapa akun user.
- Kategori refill station.
- Minimal 10 data lokasi refill station.
- Beberapa laporan contoh.

Data seeder harus realistis dan memiliki relasi yang benar.

Gunakan akun pengujian yang terdokumentasi di README. Jangan menyimpan password asli atau kredensial sensitif di repository.

---

# 7. RESTFUL API SPECIFICATION

Semua endpoint berada di bawah prefix:

`/api`

## 7.1 Authentication

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | /api/register | Registrasi |
| POST | /api/login | Login |
| POST | /api/logout | Logout |
| GET | /api/user | Profil pengguna aktif |

## 7.2 Refill Points

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/refill-points | Daftar lokasi |
| GET | /api/refill-points/{id} | Detail lokasi |
| POST | /api/refill-points | Tambah lokasi |
| PUT | /api/refill-points/{id} | Ubah lokasi |
| DELETE | /api/refill-points/{id} | Hapus lokasi |

Endpoint pengelolaan lokasi harus dilindungi autentikasi dan otorisasi admin.

Endpoint publik hanya boleh menampilkan lokasi yang aktif dan terverifikasi.

## 7.3 Categories

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/categories | Daftar kategori |
| GET | /api/categories/{id} | Detail kategori |
| POST | /api/categories | Tambah kategori |
| PUT | /api/categories/{id} | Ubah kategori |
| DELETE | /api/categories/{id} | Hapus kategori |

Pengelolaan kategori hanya dapat dilakukan admin.

## 7.4 Reports

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/reports | Daftar laporan |
| GET | /api/reports/{id} | Detail laporan |
| POST | /api/reports | Membuat laporan |
| PUT | /api/reports/{id} | Mengubah laporan |
| DELETE | /api/reports/{id} | Menghapus laporan |

User hanya dapat mengakses dan mengelola laporan miliknya.

Admin dapat melihat seluruh laporan dan memperbarui statusnya.

## 7.5 Dashboard

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/dashboard/stats | Statistik dashboard admin |

## 7.6 Search, Filter, and Pagination

Endpoint daftar lokasi wajib mendukung:

- Search.
- Filter kategori.
- Filter status jika relevan untuk admin.
- Pagination.

Contoh:

`GET /api/refill-points?search=kampus`

`GET /api/refill-points?category_id=1`

`GET /api/refill-points?page=1&per_page=10`

`GET /api/refill-points?search=kampus&category_id=1&page=1`

Pagination harus diproses oleh backend Laravel.

---

# 8. API RESPONSE & VALIDATION STANDARD

Gunakan format respons JSON yang konsisten.

Contoh sukses:

```json
{
  "success": true,
  "message": "Data berhasil diambil",
  "data": []
}
```

Contoh error validasi:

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

HTTP status code yang harus ditangani:

- 200: OK.
- 201: Created.
- 204: No Content.
- 401: Unauthorized.
- 403: Forbidden.
- 404: Not Found.
- 422: Validation Error.
- 500: Internal Server Error.

Seluruh input wajib divalidasi di backend.

Jangan hanya mengandalkan validasi frontend.

---

# 9. FRONTEND & USER EXPERIENCE

## 9.1 General UI Requirements

Buat desain modern, minimalis, bersih, dan profesional.

Karakter visual:

- Dominasi warna hijau dan putih.
- Warna hijau merepresentasikan keberlanjutan dan lingkungan.
- Typography mudah dibaca.
- Spacing konsisten.
- Card dengan rounded corners yang proporsional.
- Navigasi intuitif.
- Icon menggunakan Lucide React.
- Layout responsif.

Hindari desain yang terlalu ramai, terlalu banyak gradient, atau penggunaan animasi berlebihan.

## 9.2 Required UI States

Setiap fitur yang melakukan request API harus menangani:

**Loading State**

Menampilkan loading spinner atau skeleton ketika data sedang diambil.

**Error State**

Menampilkan pesan kesalahan yang informatif apabila request gagal.

**Empty State**

Menampilkan informasi ketika belum ada data.

**Success State**

Menampilkan notifikasi ketika operasi berhasil.

## 9.3 Responsive Design

Aplikasi harus berjalan dengan baik pada:

- Desktop.
- Laptop.
- Tablet.
- Smartphone.

Pastikan navigasi, tabel, form, card, dan peta tetap dapat digunakan pada layar kecil.

## 9.4 Asynchronous CRUD

Seluruh operasi CRUD utama harus menggunakan Fetch API.

Jangan menggunakan full-page reload setelah:

- Menambahkan data.
- Mengubah data.
- Menghapus data.
- Melakukan pencarian.
- Mengganti filter.
- Mengganti halaman pagination.

Setelah API mengembalikan respons sukses, perbarui data pada antarmuka.

---

# 10. APPLICATION PAGE STRUCTURE

Struktur halaman yang diharapkan:

## Public Pages

- `/` — Landing Page.
- `/explore` — Direktori lokasi.
- `/map` — Peta interaktif.
- `/locations/[id]` — Detail lokasi.
- `/login` — Login.
- `/register` — Registrasi.

## User Pages

- `/dashboard` — Dashboard pengguna.
- `/my-reports` — Riwayat laporan.
- `/reports/create` — Form laporan.
- `/profile` — Profil pengguna.

## Admin Pages

- `/admin` — Dashboard administrator.
- `/admin/locations` — Manajemen lokasi.
- `/admin/categories` — Manajemen kategori.
- `/admin/reports` — Manajemen laporan.
- `/admin/users` — Informasi pengguna.

Lindungi halaman sesuai role masing-masing.

Jangan mengandalkan proteksi halaman frontend saja. Semua endpoint sensitif tetap harus dilindungi backend.

---

# 11. PROJECT FOLDER STRUCTURE

Pisahkan frontend dan backend.

```text
refillmap/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   ├── types/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   ├── Requests/
│   │   │   └── Middleware/
│   │   ├── Models/
│   │   └── Policies/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── routes/
│   │   └── api.php
│   └── ...
│
├── docs/
│   ├── ERD.md
│   ├── API_DOCUMENTATION.md
│   └── SYSTEM_ARCHITECTURE.md
│
└── README.md
```

Struktur boleh disesuaikan dengan konvensi framework, tetapi pemisahan frontend dan backend harus dipertahankan.

---

# 12. ENVIRONMENT CONFIGURATION

Frontend menggunakan environment variable:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Backend menggunakan konfigurasi database MySQL:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=refillmap
DB_USERNAME=root
DB_PASSWORD=
```

Jangan menuliskan secret, token, password produksi, atau kredensial sensitif secara langsung dalam source code.

Konfigurasikan CORS agar frontend dapat berkomunikasi dengan backend selama development.

---

# 13. TEAM DEVELOPMENT RESPONSIBILITIES

Pembagian tanggung jawab:

| Anggota | Role | Tanggung Jawab |
|---|---|---|
| Naufal | Project Lead & Integration | Arsitektur, integrasi, code review, QA, dokumentasi |
| Robi | Backend Developer | Database, migration, Eloquent, CRUD lokasi, kategori |
| Syahrial | Frontend Developer | Next.js, UI/UX, dashboard, reusable components |
| Ismail | Backend Developer | Authentication, authorization, user, reports |
| Farid | Geospatial Developer | Leaflet, OpenStreetMap, marker, geolocation |

Setiap anggota harus melakukan commit pada branch masing-masing dan menggabungkan perubahan melalui pull request atau proses review.

Gunakan kontrak API yang disepakati sebelum frontend dan backend dikerjakan secara paralel.

Jangan mengubah nama endpoint, struktur JSON, nama kolom database, atau kontrak API tanpa koordinasi dengan anggota terkait.

---

# 14. DEVELOPMENT PHASES

AI Agent harus mengikuti tahapan berikut.

**Phase 1 — Project Planning**

- Memahami seluruh spesifikasi.
- Menyiapkan struktur repository.
- Membuat ERD.
- Menentukan kontrak API.
- Menentukan struktur halaman.
- Membuat daftar pekerjaan.

**Phase 2 — Backend Development**

- Setup Laravel.
- Konfigurasi MySQL.
- Migration dan seeder.
- Model dan relasi.
- Authentication.
- RESTful API.
- Validasi.
- Pengujian API.

**Phase 3 — Frontend Development**

- Setup Next.js.
- Membuat design system.
- Membuat layout dan halaman.
- Membuat API service.
- Mengintegrasikan autentikasi.
- Mengimplementasikan CRUD.
- Membuat loading/error/empty state.

**Phase 4 — Map Integration**

- Integrasi Leaflet.
- Integrasi OpenStreetMap.
- Menampilkan marker.
- Memilih koordinat.
- Menangani fallback.

**Phase 5 — System Integration**

- Menghubungkan seluruh frontend dan backend.
- Menguji seluruh endpoint.
- Menguji role dan permission.
- Menguji search, filter, dan pagination.
- Menguji seluruh operasi CRUD.

**Phase 6 — Final Testing & Documentation**

- Pengujian desktop dan mobile.
- Memastikan browser console bersih.
- Memperbaiki bug.
- Melengkapi README.
- Dokumentasi API.
- Menyiapkan demo.

---

# 15. ACCEPTANCE CRITERIA

Aplikasi dianggap memenuhi spesifikasi apabila:

1. Laravel berhasil berjalan dan terhubung dengan MySQL.
2. Migration dan seeder berhasil dijalankan.
3. Database memiliki minimal tiga tabel utama dengan relasi yang benar.
4. Registrasi dan login berfungsi.
5. Admin dan user memiliki hak akses berbeda.
6. Daftar lokasi dapat ditampilkan dari API.
7. Search, filter, dan pagination berfungsi.
8. Admin dapat melakukan CRUD lokasi dan kategori.
9. User dapat membuat dan mengelola laporan miliknya.
10. Admin dapat mengelola status laporan.
11. Peta interaktif dapat menampilkan lokasi.
12. Seluruh CRUD utama menggunakan Fetch API.
13. Tidak ada full-page reload pada operasi CRUD.
14. Loading, error, empty, dan success state tersedia.
15. API mengembalikan HTTP status code yang tepat.
16. Aplikasi responsif pada desktop dan mobile.
17. Tidak terdapat error yang tidak tertangani pada browser console.
18. Git repository memiliki riwayat commit yang jelas.
19. README dan dokumentasi endpoint tersedia.
20. Aplikasi dapat dijalankan dan didemonstrasikan.

---

# 16. MASTER INSTRUCTIONS FOR AI CODING AGENT

Anda bertindak sebagai Senior Full-Stack Software Engineer yang bertanggung jawab membantu pengembangan RefillMap.

Gunakan seluruh spesifikasi dalam dokumen ini sebagai acuan utama.

Aturan pengembangan:

1. Jangan mengubah konsep utama RefillMap.
2. Jangan mengganti teknologi utama yang telah ditentukan.
3. Jangan menambahkan fitur besar yang tidak tercantum dalam spesifikasi tanpa persetujuan.
4. Prioritaskan fungsionalitas daripada sekadar tampilan visual.
5. Pastikan seluruh data dinamis berasal dari Laravel API.
6. Jangan menggunakan data dummy hardcoded sebagai pengganti API pada fitur yang seharusnya menggunakan database.
7. Gunakan struktur kode modular dan reusable.
8. Gunakan validasi backend dan frontend.
9. Terapkan autentikasi dan otorisasi dengan benar.
10. Pastikan seluruh operasi CRUD menggunakan asynchronous Fetch API.
11. Tangani seluruh kemungkinan error request.
12. Jangan menghapus atau mengubah kode yang sudah berfungsi tanpa memahami dampaknya.
13. Jangan membuat migration duplikat atau mengganti struktur database secara sembarangan.
14. Jangan mengarang endpoint atau field yang tidak terdapat dalam kontrak API.
15. Pastikan frontend dan backend menggunakan struktur data yang konsisten.

### Working Method

Sebelum melakukan implementasi:

- Periksa struktur repository.
- Periksa file yang sudah tersedia.
- Identifikasi pekerjaan yang sudah selesai.
- Jangan mengulang implementasi yang sudah berfungsi.
- Buat rencana implementasi sebelum mengubah banyak file.

Ketika mengerjakan fitur:

- Implementasikan secara bertahap.
- Jelaskan file yang dibuat atau diubah.
- Jelaskan dependensi yang diperlukan.
- Jalankan pengujian setelah implementasi.
- Perbaiki error sebelum melanjutkan ke fitur berikutnya.

Jangan mengklaim suatu fitur sudah selesai apabila belum diuji.

### Final Development Goal

Hasil akhir harus berupa aplikasi web RefillMap yang benar-benar berjalan, memiliki frontend Next.js dan backend Laravel RESTful API yang terintegrasi dengan MySQL, memiliki peta interaktif, autentikasi, manajemen lokasi, pelaporan pengguna, dan seluruh fitur yang ditentukan dalam spesifikasi.

Prioritas utama adalah memenuhi seluruh persyaratan UAS Pemrograman Web 2026/2027 dengan kualitas kode, keamanan, fungsionalitas, dan pengalaman pengguna yang baik.

**END OF SYSTEM CORE SPECIFICATION**
