"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Search } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button, buttonClassName } from "@/components/ui/Button";
import { LocationCard } from "@/components/locations/LocationCard";
import { getCategoryIcon } from "@/components/locations/CategoryIllustration";
import {
  CinematicParallaxProvider,
  HeroParallaxSlot,
} from "@/components/landing/CinematicParallaxStage";
import { InteractiveFeatureShowcase } from "@/components/landing/InteractiveFeatureShowcase";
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
  const [layoutVersion, setLayoutVersion] = useState(0);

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
        setLayoutVersion((v) => v + 1);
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
    router.push(
      trimmed ? `/explore?search=${encodeURIComponent(trimmed)}` : "/explore"
    );
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#063B38]">
      <Navbar variant="hero" />

      <CinematicParallaxProvider layoutVersion={layoutVersion}>
        <main id="landing-scroll-root" className="relative flex-1">
          {/* =================================================================
              1. HERO SECTION (Clean, Balanced Deep Teal Product Showcase)
              Left: Editorial headline, concise subtitle, primary search bar, single Map CTA
              Right: Dedicated open safe area for bottle + flowing liquid water + ice + lime
             ================================================================= */}
          <section
            id="hero-section"
            className="relative overflow-hidden bg-gradient-to-br from-[#063B38] via-[#064A45] to-[#07665C] pt-28 pb-20 sm:pt-32 sm:pb-24 lg:flex lg:min-h-[88vh] lg:items-center lg:pt-28 lg:pb-20"
          >
            {/* Focused studio turquoise spotlight strictly behind right visual */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-[5%] h-[460px] w-[460px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(19,184,166,0.34)_0%,rgba(8,125,112,0.14)_50%,rgba(6,59,56,0)_75%)] blur-2xl"
            />

            <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
              <div
                data-content-zone
                className="relative z-20 min-w-0 lg:col-span-6"
              >
                <h1 className="font-display text-4xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
                  Air minum bersih, selalu dekat dengan Anda.
                </h1>

                <p className="mt-5 max-w-md text-base leading-relaxed text-[#C6E4E0] sm:text-lg">
                  Temukan titik isi ulang air minum terverifikasi di sekitar
                  Anda melalui direktori dan peta interaktif.
                </p>

                {/* Primary Search Bar */}
                <form
                  onSubmit={handleSearch}
                  className="mt-8 flex max-w-lg flex-col gap-2 rounded-2xl bg-white/96 p-1.5 shadow-[0_18px_44px_-18px_rgba(3,31,29,0.5)] sm:flex-row"
                  role="search"
                  aria-label="Cari lokasi isi ulang"
                >
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nama lokasi atau alamat..."
                      aria-label="Nama lokasi atau alamat"
                      className="rf-search-hero"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="md"
                    className="rounded-xl bg-[#063B38] px-6 text-white hover:bg-[#087D70]"
                  >
                    Cari
                  </Button>
                </form>

                {/* Single Focused CTA to Interactive Map */}
                <div className="mt-5">
                  <Link
                    href="/map"
                    className="inline-flex h-11 items-center justify-center rounded-full bg-[#13B8A6] px-6 text-sm font-semibold text-[#042725] transition-colors hover:bg-[#2DD4BF]"
                  >
                    Buka Peta Interaktif
                  </Link>
                </div>
              </div>

              {/* Right 6 cols: Open Safe Area for Bottle + Flowing Liquid + Ice + Lime */}
              <div className="relative min-w-0 lg:col-span-6">
                <HeroParallaxSlot />
              </div>
            </div>
          </section>

          {/* =================================================================
              2. CATEGORIES SECTION (Emerald -> Turquoise transition)
              Left (36%): Dedicated Safe Area where Bottle & Liquid glide LEFT
              Right (64%): Heading + Individual Scroll-Driven Category Cards
             ================================================================= */}
          {categories.length > 0 && (
            <section
              id="categories-section"
              className="relative overflow-hidden bg-gradient-to-b from-[#07665C] via-[#087D70] to-[#0A9485] py-16 sm:py-20 lg:py-24"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-[6%] h-80 w-80 -translate-y-1/2 rounded-full bg-[#13B8A6]/20 blur-3xl"
              />

              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="grid items-center gap-8 lg:grid-cols-[36%_1fr] lg:gap-10">
                  {/* Left 36% Dedicated Safe Area */}
                  <div
                    data-parallax-slot="categories"
                    aria-hidden="true"
                    className="hidden lg:block lg:h-[360px]"
                  />

                  {/* Right 64% Category Content (each card has its OWN individual ScrollTrigger!) */}
                  <div
                    data-content-zone
                    className="relative z-20 min-w-0"
                  >
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                          Kategori lokasi isi ulang
                        </h2>
                        <p className="mt-1.5 text-sm text-[#CBEBE6]">
                          Pilih jenis fasilitas sesuai rute aktivitas harian
                          Anda.
                        </p>
                      </div>
                      <Link
                        href="/explore"
                        className="text-sm font-semibold text-[#5EEAD4] transition-colors hover:text-white"
                      >
                        Lihat semua
                      </Link>
                    </div>

                    <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {categories.slice(0, 4).map((category, idx) => {
                        const Icon = getCategoryIcon(category.slug);
                        return (
                          <Link
                            key={category.id}
                            href={`/explore?category_id=${category.id}`}
                            data-card-individual
                            data-card-group="category"
                            data-card-col={idx % 2}
                            className="group flex items-start gap-4 rounded-2xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur-md transition-colors duration-200 hover:border-[#5EEAD4]/60 hover:bg-white/[0.14] will-change-transform"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#13B8A6]/22 text-[#5EEAD4] transition-colors group-hover:bg-[#13B8A6] group-hover:text-[#042725]">
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="truncate text-sm font-bold text-white">
                                  {category.name}
                                </h3>
                                <span className="shrink-0 text-xs font-semibold text-[#5EEAD4]">
                                  {category.refill_points_count ?? 0}
                                </span>
                              </div>
                              {category.description && (
                                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#C6E5E0]">
                                  {category.description}
                                </p>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Smooth Color Bridge: Turquoise -> Soft White */}
          <div
            aria-hidden="true"
            className="h-20 bg-gradient-to-b from-[#0A9485] via-[#7AD4CA]/40 to-[#F7F8F6]"
          />

          {/* =================================================================
              3. VERIFIED LOCATIONS DIRECTORY (Soft White #F7F8F6)
              Includes clean Directory Metrics moved out of the Hero +
              Individual Per-Card ScrollTrigger on every LocationCard row!
             ================================================================= */}
          <section
            id="locations-section"
            className="relative bg-[#F7F8F6] py-14 sm:py-18 lg:py-22"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="grid items-start gap-8 lg:grid-cols-[1fr_32%] lg:gap-10">
                {/* Left 68% Directory & Individual Scroll-Driven Cards */}
                <div
                  data-content-zone
                  className="relative z-20 min-w-0"
                >
                  <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                        Lokasi isi ulang terverifikasi
                      </h2>
                      <p className="mt-1.5 text-sm text-ink-secondary">
                        Titik aktif yang telah diperiksa dan siap digunakan
                        masyarakat.
                      </p>
                    </div>
                    <Link
                      href="/explore"
                      className={buttonClassName({
                        variant: "outline",
                        size: "sm",
                        className: "rounded-full px-4",
                      })}
                    >
                      Lihat Semua
                    </Link>
                  </div>

                  {/* Clean Live API Directory Metrics Band (moved out of Hero) */}
                  <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
                    {[
                      {
                        label: "Lokasi Terverifikasi",
                        value: loading || error ? "—" : totalLocations ?? 0,
                      },
                      {
                        label: "Kategori Fasilitas",
                        value:
                          loading || error
                            ? "—"
                            : totalCategories ?? categories.length,
                      },
                      {
                        label: "Titik Aktif di Peta",
                        value: loading || error ? "—" : mapLocations.length,
                      },
                    ].map((metric, idx) => (
                      <div
                        key={metric.label}
                        data-card-individual
                        data-card-group="stat"
                        data-card-col={idx}
                        className="min-w-0 rounded-2xl border border-border/80 bg-white px-2.5 py-3 will-change-transform sm:px-4 sm:py-3.5"
                      >
                        <p className="font-display text-xl font-bold text-brand sm:text-2xl">
                          {metric.value}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug font-medium text-ink-secondary sm:text-xs">
                          {metric.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* 2-Column Compact Location Cards (Individual ScrollTrigger per card!) */}
                  <div className="mt-6">
                    {loading ? (
                      <SkeletonCardGrid count={4} />
                    ) : error ? (
                      <ErrorState
                        title="Koneksi ke Direktori Terputus"
                        message={error}
                        onRetry={() => void loadData()}
                      />
                    ) : locations.length === 0 ? (
                      <EmptyState
                        icon={<MapPin className="h-5 w-5" />}
                        title="Belum ada lokasi tersedia"
                        description="Saat ini belum ada stasiun isi ulang aktif dan terverifikasi pada database."
                      />
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {locations.slice(0, 6).map((loc, idx) => (
                          <div
                            key={loc.id}
                            data-card-individual
                            data-card-group="location"
                            data-card-col={idx % 2}
                            className="h-full will-change-transform"
                          >
                            <LocationCard location={loc} compact />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right 32% Dedicated Sticky Safe Area for Bottle & Liquid */}
                <div
                  data-parallax-slot="locations"
                  aria-hidden="true"
                  className="hidden lg:sticky lg:top-24 lg:block lg:h-[420px]"
                />
              </div>
            </div>
          </section>

          {/* =================================================================
              4. INTERACTIVE MAP PREVIEW (Clean Neutral Surface #FFFFFF)
              Header above map; Leaflet maximized; bottle & splash compact in XL right slot.
             ================================================================= */}
          <section
            id="map-section"
            className="relative border-t border-border/60 bg-gradient-to-b from-[#F7F8F6] via-white to-white py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div
                data-content-zone
                className="relative z-20 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end"
              >
                <div className="max-w-xl">
                  <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                    Sebaran lokasi di peta interaktif
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                    Pilih marker untuk melihat alamat serta jam layanan, atau
                    aktifkan geolokasi untuk menemukan titik terdekat dari
                    posisi Anda.
                  </p>
                </div>

                <Link
                  href="/map"
                  className={buttonClassName({
                    variant: "primary",
                    size: "md",
                    className: "rounded-full px-6",
                  })}
                >
                  Buka Peta Penuh
                </Link>
              </div>

              <div className="mt-7 grid grid-cols-1 items-center gap-6 xl:grid-cols-[1fr_260px]">
                <div
                  data-content-zone
                  className="relative z-20 min-w-0 overflow-hidden rounded-2xl border border-border bg-canvas p-1.5"
                >
                  <RefillMapView
                    locations={mapLocations}
                    heightClassName="h-88 sm:h-104 lg:h-[440px]"
                    isLoading={loading}
                    error={error}
                    onRetry={() => void loadData()}
                  />
                </div>

                {/* Dedicated Right 260px Safe Area on XL (>= 1280px) */}
                <div
                  data-parallax-slot="map"
                  aria-hidden="true"
                  className="hidden xl:block xl:h-[360px]"
                />
              </div>
            </div>
          </section>

          {/* Smooth Color Bridge: White -> Deep Teal */}
          <div
            aria-hidden="true"
            className="h-20 bg-gradient-to-b from-white via-[#7BC9BF]/35 to-[#063B38]"
          />

          {/* =================================================================
              5. INTERACTIVE FEATURE SHOWCASE (Deep Teal #063B38)
             ================================================================= */}
          <section
            id="benefits-section"
            className="relative bg-gradient-to-b from-[#063B38] to-[#042D2A] py-16 sm:py-20 lg:py-24"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <InteractiveFeatureShowcase
                totalLocations={totalLocations}
                totalCategories={totalCategories}
              />
            </div>
          </section>
        </main>
      </CinematicParallaxProvider>

      <div className="relative z-20">
        <Footer />
      </div>
    </div>
  );
}
