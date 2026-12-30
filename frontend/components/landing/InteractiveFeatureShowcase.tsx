"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Layers,
  MapPin,
  Pause,
  Play,
  Search,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ShowcaseItem {
  id: string;
  label: string;
  headline: string;
  description: string;
  highlight: string;
  ctaLabel: string;
  ctaHref: string;
  icon: typeof ShieldCheck;
}

const AUTO_ADVANCE_MS = 6000;

export function InteractiveFeatureShowcase({
  totalLocations,
  totalCategories,
}: {
  totalLocations: number | null;
  totalCategories: number | null;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const items: ShowcaseItem[] = [
    {
      id: "verified",
      label: "Data Terverifikasi",
      headline: "Setiap titik publik melewati pemeriksaan admin.",
      description:
        "Alamat, jam operasional, kelengkapan fasilitas, dan status operasional diverifikasi terlebih dahulu sebelum tampil di direktori publik.",
      highlight:
        totalLocations !== null
          ? `${totalLocations} titik aktif telah diverifikasi`
          : "Verifikasi berlapis oleh admin",
      ctaLabel: "Lihat Lokasi Terverifikasi",
      ctaHref: "/explore",
      icon: ShieldCheck,
    },
    {
      id: "open-access",
      label: "Akses Mudah & Terbuka",
      headline: "Cari dan filter stasiun isi ulang tanpa harus login.",
      description:
        "Temukan titik terdekat menurut nama tempat, alamat, atau kategori fasilitas dalam hitungan detik langsung dari direktori maupun peta interaktif.",
      highlight:
        totalCategories !== null
          ? `${totalCategories} kategori ruang publik & komunitas`
          : "Pencarian instan tanpa login",
      ctaLabel: "Buka Peta Interaktif",
      ctaHref: "/map",
      icon: Layers,
    },
    {
      id: "community-report",
      label: "Pelaporan Kondisi Nyata",
      headline: "Bantu menjaga akurasi informasi bersama komunitas.",
      description:
        "Laporkan keran rusak, air habis, atau perubahan jam layanan lengkap dengan foto pendukung, lalu pantau status penanganannya secara transparan.",
      highlight: "Pelacakan status: Menunggu → Diproses → Selesai",
      ctaLabel: "Kirim Laporan Kondisi",
      ctaHref: "/reports/create",
      icon: Flag,
    },
  ];

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      setAutoPlay(false);
    }
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) setAutoPlay(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!autoPlay || reducedMotion) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [autoPlay, reducedMotion, items.length]);

  const current = items[activeIndex];
  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % items.length);

  return (
    <div className="relative z-20 w-full min-w-0" data-content-zone>
      {/* Top Row: Editorial Heading + Manual Controls */}
      <div className="flex flex-col items-start justify-between gap-4 sm:gap-5 md:flex-row md:items-end">
        <div className="min-w-0 max-w-xl">
          <p className="text-xs font-semibold tracking-wider text-[#5EEAD4] uppercase">
            Keunggulan RefillMap
          </p>
          <h2 className="mt-2 font-display text-2xl leading-tight font-bold text-white sm:text-3xl lg:text-4xl">
            Dirancang agar isi ulang air minum jadi kebiasaan sehari-hari.
          </h2>
        </div>

        {/* Manual Showcase Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((prev) => !prev)}
            aria-label={
              autoPlay
                ? "Jeda pergantian otomatis keunggulan"
                : "Putar pergantian otomatis keunggulan"
            }
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 text-xs font-medium text-white/90 transition-colors hover:border-[#13B8A6] hover:bg-white/14"
          >
            {autoPlay ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Putar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={goPrev}
            aria-label="Keunggulan sebelumnya"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition-colors hover:border-[#13B8A6] hover:bg-white/16"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Keunggulan berikutnya"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition-colors hover:border-[#13B8A6] hover:bg-white/16"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Interactive Showcase Split */}
      <div className="mt-7 grid grid-cols-1 gap-5 sm:mt-10 sm:gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left: Interactive Selector Tabs */}
        <div
          role="tablist"
          aria-label="Pilih keunggulan RefillMap"
          className="min-w-0 space-y-2.5 sm:space-y-3 lg:col-span-5"
        >
          {items.map((item, idx) => {
            const Icon = item.icon;
            const active = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-card-individual
                data-card-group="showcase"
                data-card-col={idx}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "group relative flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all duration-250 sm:gap-4 sm:px-5 sm:py-4",
                  active
                    ? "border-[#13B8A6]/65 bg-white/[0.12] text-white shadow-[0_14px_34px_-16px_rgba(0,0,0,0.45)]"
                    : "border-white/10 bg-white/[0.04] text-white/75 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                )}
              >
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors sm:h-11 sm:w-11",
                    active
                      ? "bg-[#13B8A6] text-[#042725]"
                      : "bg-white/10 text-[#5EEAD4] group-hover:bg-white/15"
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold break-words">{item.label}</p>
                  <p
                    className={cn(
                      "mt-0.5 text-xs leading-snug break-words sm:truncate",
                      active ? "text-[#BFE8E2]" : "text-white/55"
                    )}
                  >
                    {item.highlight}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Animated Content & Interactive Illustration Stage */}
        <div
          role="tabpanel"
          aria-live="polite"
          className="relative min-w-0 overflow-hidden rounded-2xl border border-white/14 bg-gradient-to-br from-white/[0.09] to-white/[0.03] p-4 backdrop-blur-md sm:rounded-3xl sm:p-8 lg:col-span-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#13B8A6]/22 blur-3xl"
          />

          <div
            key={current.id}
            className="rf-showcase-enter relative z-10 grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-center sm:gap-6"
          >
            {/* Animated Typography Column */}
            <div className="min-w-0 sm:col-span-7">
              <p className="text-xs font-semibold text-[#5EEAD4]">
                {current.label}
              </p>
              <h3 className="mt-2 font-display text-xl leading-snug font-bold break-words text-white sm:text-2xl">
                {current.headline}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed break-words text-[#C4E4DF] sm:mt-3">
                {current.description}
              </p>

              <div className="mt-5 sm:mt-6">
                <Link
                  href={current.ctaHref}
                  className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#13B8A6] px-5 text-xs font-semibold text-[#042725] transition-colors hover:bg-[#2DD4BF] sm:w-auto"
                >
                  {current.ctaLabel}
                </Link>
              </div>
            </div>

            {/* Motion Illustration Preview Column */}
            <div className="min-w-0 sm:col-span-5">
              {current.id === "verified" && (
                <div className="space-y-3 rounded-2xl border border-white/12 bg-[#042B28]/80 p-3.5 sm:p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#13B8A6]/20 text-[#5EEAD4] sm:h-10 sm:w-10">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">
                        Status Verifikasi
                      </p>
                      <p className="text-[11px] text-[#5EEAD4]">
                        Aktif & Terverifikasi
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 border-t border-white/10 pt-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#BFE5E0]">
                      <span>Koordinat GPS</span>
                      <span className="shrink-0 font-semibold text-white">Valid</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#BFE5E0]">
                      <span>Jam Layanan</span>
                      <span className="shrink-0 font-semibold text-white">Tercatat</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#BFE5E0]">
                      <span>Total Publik</span>
                      <span className="shrink-0 font-semibold text-[#5EEAD4]">
                        {totalLocations ?? "—"} titik
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {current.id === "open-access" && (
                <div className="space-y-3 rounded-2xl border border-white/12 bg-[#042B28]/80 p-3.5 sm:p-4">
                  <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-xs text-white/80">
                    <Search
                      className="h-3.5 w-3.5 shrink-0 text-[#5EEAD4]"
                      aria-hidden="true"
                    />
                    <span className="truncate">Taman kota, kampus...</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["Ruang Publik", "Kampus", "Komunitas"].map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#13B8A6]/18 px-2.5 py-1 text-[11px] font-medium text-[#99F6E4]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 border-t border-white/10 pt-2.5 text-[11px] text-[#BFE5E0]">
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-[#5EEAD4]"
                      aria-hidden="true"
                    />
                    <span>Tanpa login untuk mencari lokasi</span>
                  </div>
                </div>
              )}

              {current.id === "community-report" && (
                <div className="space-y-2.5 rounded-2xl border border-white/12 bg-[#042B28]/80 p-3.5 sm:p-4">
                  <p className="text-xs font-bold text-white">
                    Alur Tindak Lanjut
                  </p>
                  {[
                    { step: "Laporan Diterima", state: "Menunggu", active: true },
                    { step: "Peninjauan Admin", state: "Diproses", active: true },
                    { step: "Data Diperbarui", state: "Selesai", active: false },
                  ].map((row) => (
                    <div
                      key={row.step}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px]"
                    >
                      <span className="min-w-0 truncate text-[#D2ECE8]">{row.step}</span>
                      <span
                        className={cn(
                          "shrink-0 font-semibold",
                          row.active ? "text-[#5EEAD4]" : "text-white/60"
                        )}
                      >
                        {row.state}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
