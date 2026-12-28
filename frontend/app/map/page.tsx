"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, List, Map as MapIcon, MapPin, Clock, ArrowUpRight } from "lucide-react";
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
            // The API returns every status to admins; this page is the public map.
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
        // An aborted request must not end the loading state of its replacement.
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

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
      <Navbar />

      {/* Mobile Tab Switcher */}
      <div className="flex border-b border-border bg-white p-2 lg:hidden">
        <div className="grid w-full grid-cols-2 gap-1 rounded-md bg-surface-muted p-1">
          <button
            type="button"
            onClick={() => setMobileView("map")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition-colors",
              mobileView === "map"
                ? "bg-white text-brand shadow-xs"
                : "text-ink-secondary"
            )}
          >
            <MapIcon className="h-3.5 w-3.5" />
            Peta ({locations.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileView("list")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition-colors",
              mobileView === "list"
                ? "bg-white text-brand shadow-xs"
                : "text-ink-secondary"
            )}
          >
            <List className="h-3.5 w-3.5" />
            Daftar ({locations.length})
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Directory Rail */}
        <aside
          className={cn(
            "flex min-h-0 w-full flex-col border-border bg-white lg:w-92.5 lg:flex-none lg:border-r",
            mobileView === "map" ? "shrink-0" : "flex-1"
          )}
        >
          <div className="grid grid-cols-2 gap-2 border-b border-border p-3 lg:grid-cols-1 lg:gap-3 lg:p-4">
            <div className="hidden lg:block">
              <h1 className="font-display text-xl font-semibold text-ink">
                Peta Refill Station
              </h1>
              <p className="text-xs text-ink-muted">
                {loading
                  ? "Memuat koordinat lokasi..."
                  : `${locations.length} lokasi aktif & terverifikasi`}
              </p>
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
                className="rf-control h-9 pr-3 pl-9 text-xs"
              />
            </div>

            <Select
              aria-label="Filter kategori peta"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-9 text-xs"
            >
              <option value="">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </Select>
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
                    className="h-24 animate-pulse rounded-md bg-surface-muted"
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
                          "cursor-pointer rounded-md border p-3 transition-colors",
                          selected
                            ? "border-brand bg-brand-soft/60"
                            : "border-border bg-white hover:border-border-strong hover:bg-canvas/50"
                        )}
                      >
                        <p className="text-[10px] font-semibold tracking-wider text-brand-mid uppercase">
                          {loc.category?.name || "Refill Station"}
                        </p>
                        <h2 className="mt-0.5 text-sm font-semibold text-ink">
                          {loc.name}
                        </h2>
                        <p className="mt-1 flex items-start gap-1 text-xs text-ink-secondary">
                          <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-ink-muted" />
                          <span className="line-clamp-1">{loc.address}</span>
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 text-ink-muted">
                            <Clock className="h-3 w-3" />
                            {loc.operating_hours || "—"}
                          </span>
                          <Link
                            href={`/locations/${loc.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 font-semibold text-brand hover:underline"
                          >
                            Detail
                            <ArrowUpRight className="h-3 w-3" />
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

        {/* Right Interactive Map Canvas */}
        <section
          className={cn(
            "relative min-h-0 flex-1 p-2 sm:p-3 lg:block",
            mobileView === "list" ? "hidden lg:block" : "block"
          )}
        >
          <RefillMapView
            locations={locations}
            selectedId={selectedId}
            onSelectLocation={(loc) => setSelectedId(loc.id)}
            onDeselectLocation={(loc) =>
              setSelectedId((current) => (current === loc.id ? null : current))
            }
            heightClassName="h-full"
            isLoading={loading}
            error={error}
            onRetry={() => void loadLocations()}
          />
        </section>
      </div>
    </div>
  );
}
