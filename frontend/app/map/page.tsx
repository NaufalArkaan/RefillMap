"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock,
  List,
  Map as MapIcon,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { RefillMapView } from "@/components/map/RefillMapView";
import { Select } from "@/components/ui/Input";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useDebounce } from "@/hooks/useDebounce";
import { locationService } from "@/services/location.service";
import { categoryService } from "@/services/category.service";
import { getErrorMessage } from "@/services/api";
import { cn } from "@/lib/utils";
import type { Category, RefillPoint } from "@/types";

export default function MapPage() {
  const [searchInput, setSearchInput] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const debouncedSearch = useDebounce(searchInput, 350);

  const [locations, setLocations] = useState<RefillPoint[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileView, setMobileView] = useState<"map" | "list">("map");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    categoryService
      .list({ per_page: 50 }, controller.signal)
      .then((res) => setCategories(res.data))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const loadLocations = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await locationService.listAll(
          {
            search: debouncedSearch.trim() || undefined,
            category_id: categoryId || undefined,
            is_active: true,
            is_verified: true,
          },
          signal
        );
        setLocations(res.data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(getErrorMessage(err));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [debouncedSearch, categoryId]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadLocations(controller.signal);
    return () => controller.abort();
  }, [loadLocations]);

  // Trigger Leaflet resize recalculation when desktop sidebar expands/collapses
  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [sidebarOpen, mobileView]);

  const hasFilters = Boolean(searchInput.trim() || categoryId);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
      <Navbar />

      {/* Mobile View Switcher */}
      <div className="flex border-b border-border bg-white p-2 lg:hidden">
        <div className="grid w-full grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1">
          <button
            type="button"
            onClick={() => setMobileView("map")}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors",
              mobileView === "map"
                ? "bg-white text-brand shadow-xs"
                : "text-ink-secondary"
            )}
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Peta ({locations.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileView("list")}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors",
              mobileView === "list"
                ? "bg-white text-brand shadow-xs"
                : "text-ink-secondary"
            )}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            Daftar ({locations.length})
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Collapsible Left Sidebar */}
        <aside
          aria-label="Daftar lokasi peta"
          className={cn(
            "flex min-h-0 flex-col border-border bg-white transition-all duration-200 lg:border-r",
            mobileView === "map" ? "shrink-0" : "flex-1",
            sidebarOpen
              ? "w-full lg:w-[372px] lg:flex-none"
              : "w-full lg:w-0 lg:overflow-hidden lg:border-r-0"
          )}
        >
          <div className="grid grid-cols-2 gap-2 border-b border-border/80 p-3 lg:grid-cols-1 lg:gap-3 lg:p-4">
            <div className="hidden items-start justify-between gap-2 lg:flex">
              <div>
                <h1 className="font-display text-lg font-bold text-ink">
                  Peta Titik Isi Ulang
                </h1>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {loading
                    ? "Memuat lokasi..."
                    : `${locations.length} lokasi aktif & terverifikasi`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Tutup panel daftar lokasi"
                title="Sembunyikan daftar lokasi"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari lokasi di peta..."
                aria-label="Cari lokasi di peta"
                className="rf-control h-9.5 pr-3 pl-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <Select
                aria-label="Filter kategori peta"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-9.5 text-xs"
              >
                <option value="">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>
                ))}
              </Select>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setCategoryId("");
                  }}
                  aria-label="Reset filter peta"
                  title="Reset filter"
                  className="inline-flex h-9.5 w-9.5 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border text-ink-muted hover:bg-surface-muted hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div
            className={cn(
              "thin-scroll flex-1 overflow-y-auto p-3",
              mobileView === "map" && "hidden lg:block"
            )}
          >
            {loading ? (
              <div className="space-y-2.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-xl bg-surface-muted"
                  />
                ))}
              </div>
            ) : error ? (
              <ErrorState
                title="Gagal memuat lokasi"
                message={error}
                onRetry={() => void loadLocations()}
                className="py-8"
              />
            ) : locations.length === 0 ? (
              <EmptyState
                title="Tidak ditemukan"
                description="Ubah filter atau kata kunci pencarian untuk menampilkan titik di peta."
                className="py-10"
              />
            ) : (
              <ul className="space-y-2">
                {locations.map((loc) => {
                  const selected = loc.id === selectedId;
                  return (
                    <li key={loc.id}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setSelectedId(loc.id);
                          setMobileView("map");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(loc.id);
                            setMobileView("map");
                          }
                        }}
                        className={cn(
                          "cursor-pointer rounded-xl border p-3.5 transition-all",
                          selected
                            ? "border-brand bg-brand-soft/65 shadow-xs"
                            : "border-border/90 bg-white hover:border-brand/40 hover:bg-canvas/70"
                        )}
                      >
                        <p className="text-[11px] font-semibold text-water">
                          {loc.category?.name || "Refill Station"}
                        </p>
                        <h2 className="mt-0.5 text-sm font-bold text-ink">
                          {loc.name}
                        </h2>
                        <p className="mt-1 flex items-start gap-1.5 text-xs text-ink-secondary">
                          <MapPin
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted"
                            aria-hidden="true"
                          />
                          <span className="line-clamp-1">{loc.address}</span>
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 text-ink-muted">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {loc.operating_hours || "—"}
                          </span>
                          <Link
                            href={`/locations/${loc.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center font-semibold text-brand hover:underline"
                          >
                            Detail
                          </Link>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Maximized Interactive Map Canvas */}
        <section
          className={cn(
            "relative min-h-0 flex-1 lg:block",
            mobileView === "list" ? "hidden lg:block" : "block"
          )}
        >
          {/* Floating Toggle to Reopen Sidebar on Desktop */}
          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka daftar lokasi"
              className="absolute top-3 left-14 z-[450] hidden cursor-pointer items-center gap-2 rounded-full border border-border bg-white/95 px-3.5 py-2 text-xs font-semibold text-ink shadow-md backdrop-blur-xs transition-colors hover:border-brand/40 hover:text-brand lg:inline-flex"
            >
              <PanelLeftOpen className="h-4 w-4 text-brand" aria-hidden="true" />
              Daftar Lokasi ({locations.length})
            </button>
          )}

          <RefillMapView
            locations={locations}
            selectedId={selectedId}
            onSelectLocation={(loc) => setSelectedId(loc.id)}
            onDeselectLocation={(loc) =>
              setSelectedId((current) => (current === loc.id ? null : current))
            }
            heightClassName="h-full"
            className="rounded-none border-0"
            isLoading={loading}
            error={error}
            onRetry={() => void loadLocations()}
          />
        </section>
      </div>
    </div>
  );
}
