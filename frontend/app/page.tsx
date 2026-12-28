"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Map as MapIcon,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Flag,
  Droplets,
  MapPin,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button, buttonClassName } from "@/components/ui/Button";
import { LocationCard } from "@/components/locations/LocationCard";
import { RefillMapView } from "@/components/map/RefillMapView";
import { EmptyState, ErrorState, SkeletonCardGrid } from "@/components/ui/States";
import { locationService } from "@/services/location.service";
import { categoryService } from "@/services/category.service";
import { getErrorMessage } from "@/services/api";
import type { Category, RefillPoint } from "@/types";

export default function HomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [locations, setLocations] = useState<RefillPoint[]>([]);
  const [mapLocations, setMapLocations] = useState<RefillPoint[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalLocations, setTotalLocations] = useState<number | null>(null);
  const [totalCategories, setTotalCategories] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [pointsRes, categoriesRes, mapRes] = await Promise.all([
        locationService.list(
          { page: 1, per_page: 6, is_active: true, is_verified: true },
          signal
        ),
        categoryService.list({ page: 1, per_page: 12 }, signal),
        locationService.listAll({ is_active: true, is_verified: true }, signal),
      ]);
      setLocations(pointsRes.data);
      setTotalLocations(pointsRes.meta.total);
      setCategories(categoriesRes.data);
      setTotalCategories(categoriesRes.meta.total);
      setMapLocations(mapRes.data);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(getErrorMessage(err));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(trimmed ? `/explore?search=${encodeURIComponent(trimmed)}` : "/explore");
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />

      <main className="flex-1">
        {/* Asymmetric Civic-Editorial Hero */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-20">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-brand-mid uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-mid" aria-hidden="true" />
                Direktori Air Minum Terbuka
              </p>
              <h1 className="mt-4 font-display text-4xl leading-[1.08] font-semibold tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
                Temukan tempat isi ulang air minum di sekitar Anda.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary">
                RefillMap menghimpun stasiun air minum terverifikasi di taman
                kota, kampus, area komersial, dan pos komunitas—lengkap dengan
                jam operasional, fasilitas, serta pelaporan kondisi langsung
                dari pengguna.
              </p>

              {/* Inline Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-8 flex max-w-xl flex-col gap-2 rounded-lg border border-border-strong bg-canvas p-1.5 sm:flex-row"
                role="search"
                aria-label="Cari lokasi isi ulang"
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama tempat atau alamat..."
                    aria-label="Nama tempat atau alamat"
                    className="rf-search-hero"
                  />
                </div>
                <Button type="submit" size="md" className="sm:px-5">
                  Cari Lokasi
                </Button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <Link
                  href="/map"
                  className="inline-flex items-center gap-1.5 font-semibold text-brand transition-colors hover:text-brand-hover"
                >
                  <MapIcon className="h-4 w-4" aria-hidden="true" />
                  Buka Peta Interaktif
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-1 text-ink-secondary transition-colors hover:text-ink"
                >
                  Lihat seluruh direktori
                </Link>
              </div>
            </div>

            {/* Right Column: Quiet Editorial Directory Card */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-lg border border-border bg-canvas">
                <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                  <span className="text-xs font-semibold tracking-wider text-ink-secondary uppercase">
                    Ringkasan Direktori
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    {totalLocations !== null ? `${totalLocations} titik aktif` : "Live API"}
                  </span>
                </div>

                <div className="bg-topo-subtle p-5">
                  <div className="grid grid-cols-2 gap-4 border-b border-border pb-5">
                    <div>
                      <p className="font-display text-3xl font-semibold text-brand">
                        {loading || error ? "—" : totalLocations ?? 0}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        Lokasi terverifikasi
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-3xl font-semibold text-ink">
                        {loading || error ? "—" : totalCategories ?? categories.length}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        Kategori fasilitas
                      </p>
                    </div>
                  </div>

                  <ul className="mt-4 space-y-2.5">
                    {loading ? (
                      Array.from({ length: 3 }).map((_, i) => (
                        <li
                          key={i}
                          className="h-12 animate-pulse rounded-md bg-white/80"
                        />
                      ))
                    ) : locations.slice(0, 3).length > 0 ? (
                      locations.slice(0, 3).map((loc) => (
                        <li key={loc.id}>
                          <Link
                            href={`/locations/${loc.id}`}
                            className="flex items-center justify-between gap-3 rounded-md border border-border bg-white px-3.5 py-2.5 transition-colors hover:border-brand/40"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-ink">
                                {loc.name}
                              </p>
                              <p className="truncate text-xs text-ink-muted">
                                {loc.category?.name || "Refill Station"} ·{" "}
                                {loc.operating_hours || "Jam belum tercantum"}
                              </p>
                            </div>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-brand" />
                          </Link>
                        </li>
                      ))
                    ) : (
                      <li className="rounded-md border border-dashed border-border-strong bg-white px-3.5 py-4 text-center text-xs text-ink-muted">
                        Belum ada data lokasi yang tersedia dari server.
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Category Index Strip */}
        {categories.length > 0 && (
          <section className="border-b border-border bg-canvas">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Telusuri menurut kategori
                </h2>
                <Link
                  href="/explore"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Semua kategori
                </Link>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {categories.slice(0, 4).map((category, idx) => (
                  <Link
                    key={category.id}
                    href={`/explore?category_id=${category.id}`}
                    className="group flex flex-col justify-between rounded-lg border border-border bg-white p-4 transition-colors hover:border-brand/50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-ink-muted">
                        0{idx + 1}
                      </span>
                      <span className="rounded bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                        {category.refill_points_count ?? 0} lokasi
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-ink group-hover:text-brand">
                      {category.name}
                    </h3>
                    {category.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                        {category.description}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Featured Locations */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-wider text-brand-mid uppercase">
                Pilihan Direktori
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Titik isi ulang terverifikasi
              </h2>
            </div>
            <Link
              href="/explore"
              className={buttonClassName({ variant: "outline", size: "sm" })}
            >
              Lihat Semua
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7">
            {loading ? (
              <SkeletonCardGrid count={3} />
            ) : error ? (
              <ErrorState
                title="Koneksi ke Direktori Terputus"
                message={error}
                onRetry={loadData}
              />
            ) : locations.length === 0 ? (
              <EmptyState
                icon={<MapPin className="h-5 w-5" />}
                title="Belum ada lokasi tersedia"
                description="Saat ini belum ada stasiun isi ulang aktif dan terverifikasi pada database."
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {locations.slice(0, 6).map((loc) => (
                  <LocationCard key={loc.id} location={loc} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Map Preview Section */}
        <section className="border-y border-border bg-white">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold tracking-wider text-brand-mid uppercase">
                Peta Interaktif
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Lihat sebaran lokasi secara visual
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                Pilih titik di peta untuk melihat nama, alamat, dan jam layanan,
                lalu langsung arahkan navigasi ke lokasi terdekat dari posisi
                Anda.
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link
                  href="/map"
                  className={buttonClassName({ variant: "primary", size: "md" })}
                >
                  Jelajahi Peta Penuh
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8">
              <RefillMapView
                locations={mapLocations}
                heightClassName="h-90 sm:h-105"
                isLoading={loading}
                error={error}
                onRetry={() => void loadData()}
              />
            </div>
          </div>
        </section>

        {/* Concise Civic Value Strip */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "Lokasi Terverifikasi",
                body: "Setiap titik publik yang tampil telah melalui pemeriksaan admin sehingga alamat dan status operasionalnya dapat diandalkan.",
              },
              {
                icon: Droplets,
                title: "Kurangi Plastik Sekali Pakai",
                body: "Membawa botol minum sendiri menjadi jauh lebih praktis ketika Anda tahu titik isi ulang aman yang berada di sepanjang rute harian.",
              },
              {
                icon: Flag,
                title: "Pelaporan Kondisi Nyata",
                body: "Menemukan keran rusak atau stasiun yang tutup? Pengguna terdaftar dapat mengirim laporan agar informasi direktori tetap akurat.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="border-t-2 border-brand/25 pt-5">
                  <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-lg font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
