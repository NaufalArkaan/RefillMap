# RefillMap — Integrasi Peta

Peta memakai **Leaflet 1.9**, **React-Leaflet 5**, dan tile **OpenStreetMap**. Semua marker berasal dari `GET /api/refill-points`; tidak ada koordinat lokasi yang ditulis di frontend.

## 1. Komponen

Halaman hanya memakai dua komponen, dengan props yang didefinisikan di `frontend/components/map/types.ts`:

| Komponen | Dipakai di | Fungsi |
| --- | --- | --- |
| `RefillMapView` | `/`, `/map`, `/locations/[id]` | Menampilkan lokasi |
| `CoordinatePicker` | `/admin/locations` | Memilih koordinat |

File lain di `components/map/` bersifat internal:

| File | Tugas |
| --- | --- |
| `MapFrame.tsx` | Bingkai peta dan penahan crash |
| `BaseMap.tsx` | Tile OSM, atribusi, zoom, penyesuaian ukuran, deteksi tile gagal |
| `RefillMapCanvas.tsx` | Marker, status data, tombol lokasi |
| `RefillMapMarker.tsx`, `RefillMapPopup.tsx` | Marker dan ringkasan lokasi |
| `UserLocation.tsx` | Posisi pengguna dan lingkaran akurasi |
| `CoordinatePickerCanvas.tsx` | Klik peta dan geser pin |
| `MapFallback.tsx`, `MapErrorBoundary.tsx` | Tampilan saat peta gagal |
| `icons.ts` | Ikon marker (warnanya di `app/globals.css`) |

Pendukung: `hooks/useGeolocation.ts` dan `lib/geo.ts` (validasi koordinat).

Leaflet membaca `window` saat diimpor. Karena itu kedua komponen publik memuat isinya lewat `next/dynamic` dengan `ssr: false`. Jangan mengimpor `leaflet`, `react-leaflet`, atau file `*Canvas.tsx` langsung dari halaman.

## 2. Menampilkan lokasi

```tsx
<RefillMapView
  locations={locations}
  selectedId={selectedId}
  onSelectLocation={(loc) => setSelectedId(loc.id)}
  onDeselectLocation={(loc) =>
    setSelectedId((current) => (current === loc.id ? null : current))
  }
  isLoading={loading}
  error={error}
  onRetry={reload}
  heightClassName="h-full"
/>
```

- Mengubah `selectedId` menggeser peta ke lokasi itu dan membuka popup-nya.
- `onDeselectLocation` dipanggil saat popup ditutup.
- Peta menyesuaikan cakupan hanya ketika hasil data berubah, bukan ketika pilihan berubah.
- `/map` dan peta beranda mengirim `is_active=true&is_verified=true`. Backend sudah membatasi data untuk publik, tetapi mengirim semua status kepada admin.
- Pencarian dan filter kategori diproses backend.

## 3. Memilih koordinat (admin)

```tsx
<CoordinatePicker
  latitude={parseLatitude(form.latitude)}
  longitude={parseLongitude(form.longitude)}
  onChange={({ latitude, longitude }) => /* isi form */}
/>
```

Klik peta menaruh pin, dan menggeser pin memperbarui nilainya. Koordinat yang diketik juga memindahkan pin. Hasil dibulatkan ke 7 desimal sesuai kolom `DECIMAL(10,7)`.

Form lokasi baru dimulai tanpa koordinat, sehingga admin harus memilih titik sebelum menyimpan.

## 4. Penanganan kondisi gagal

| Kondisi | Perilaku |
| --- | --- |
| Data dimuat, kosong, atau API gagal | Keterangan di atas peta; error disertai tombol **Coba Lagi** |
| Koordinat kosong, bukan angka, atau di luar rentang | Marker dilewati dan jumlahnya diberitahukan |
| Semua tile pada tampilan gagal | Pesan, daftar lokasi, dan **Coba Lagi** |
| Komponen peta crash | Hanya area peta yang diganti pesan; halaman tetap berjalan |
| Izin lokasi ditolak, timeout, atau posisi tidak tersedia | Pesan berbeda untuk tiap kasus; peta tetap dapat dipakai |

Geolocation hanya dipanggil setelah tombol **Lokasi Saya** ditekan. Peramban mewajibkan HTTPS atau `localhost`, jadi fitur ini tidak berjalan bila aplikasi dibuka lewat `http://<IP-LAN>` dari ponsel.

## 5. Layanan OpenStreetMap

- Atribusi OpenStreetMap wajib tetap terlihat.
- Aplikasi tidak memakai Nominatim atau geocoding.
- Server tile OSM ditujukan untuk pemakaian ringan. Untuk trafik produksi yang besar, ganti `TILE_URL` dan `TILE_ATTRIBUTION` di `BaseMap.tsx` ke penyedia lain.

## 6. Pengujian

Validasi koordinat memiliki unit test (memerlukan Node.js 22.18 atau lebih baru):

```bash
cd frontend
npm test
```

Uji peramban dijalankan pada 28 Desember 2026 memakai Playwright (Chromium headless), build produksi Next.js, dan API Laravel dengan data seeder di SQLite sementara. Hasilnya 93 dari 93 pemeriksaan lolos. Skripnya tidak disimpan di repository.

| Area | Yang diperiksa |
| --- | --- |
| Data API | Jumlah marker sama dengan API (10 lokasi); posisi marker sesuai koordinat |
| Interaksi | Klik marker, popup, pilih dari daftar, halaman detail, pencarian, filter kategori |
| Tile | Tile OSM asli termuat; kegagalan tile, daftar pengganti, dan coba lagi |
| Data bermasalah | API gagal lalu pulih, hasil kosong, koordinat tidak valid |
| Geolocation | Berhasil, ditolak, tidak tersedia, timeout; tidak dipanggil sebelum tombol ditekan |
| Admin | Klik dan geser pin, ketik manual, simpan dan edit tersimpan di Laravel |
| Responsif | 375, 390, 768, 1366, dan 1440 px: tanpa overflow, popup utuh, kontrol mudah ditekan |

Belum diuji: ponsel fisik, Safari, Firefox, dan database MySQL.
