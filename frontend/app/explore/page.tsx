"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search, Map as MapIcon, X, MapPinOff } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button, buttonClassName } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState, SkeletonCardGrid } from "@/components/ui/States";
import { LocationCard } from "@/components/locations/LocationCard";
import { useDebounce } from "@/hooks/useDebounce";
import { locationService } from "@/services/location.service";
import { categoryService } from "@/services/category.service";
import { getErrorMessage } from "@/services/api";
import { cn } from "@/lib/utils";
import type { Category, PaginationMeta, RefillPoint } from "@/types";

function parsePositiveInt(raw: string | null, fallback = 1): number {
  if (!raw || !/^\d+$/.test(raw.trim())) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

function parseCategoryParam(raw: string | null): string {
  if (!raw || !/^\d+$/.test(raw.trim())) return "";
  return raw.trim();
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlSearch = searchParams.get("search") || "";
  const urlCategory = parseCategoryParam(searchParams.get("category_id"));
  const urlPage = parsePositiveInt(searchParams.get("page"), 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [categoryId, setCategoryId] = useState(urlCategory);
  const [page, setPage] = useState(urlPage);

  const debouncedSearch = useDebounce(searchInput, 350);
  const prevDebouncedSearchRef = useRef(debouncedSearch);
  const pushedQueriesRef = useRef<Set<string>>(new Set([searchParams.toString()]));

  const [locations, setLocations] = useState<RefillPoint[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const incomingQs = searchParams.toString();
    if (pushedQueriesRef.current.has(incomingQs)) {
      pushedQueriesRef.current.delete(incomingQs);
      return;
    }
    setSearchInput(urlSearch);
    setCategoryId(urlCategory);
    setPage(urlPage);
    prevDebouncedSearchRef.current = urlSearch;
  }, [searchParams, urlSearch, urlCategory, urlPage]);

  useEffect(() => {
    if (prevDebouncedSearchRef.current !== debouncedSearch) {
      prevDebouncedSearchRef.current = debouncedSearch;
      setPage(1);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();
    categoryService
      .list({ per_page: 50 }, controller.signal)
      .then((res) => setCategories(res.data))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const syncUrl = useCallback(
    (nextSearch: string, nextCategory: string, nextPage: number) => {
      const params = new URLSearchParams();
      if (nextSearch.trim()) params.set("search", nextSearch.trim());
      if (nextCategory) params.set("category_id", nextCategory);
      if (nextPage > 1) params.set("page", String(nextPage));
      const qs = params.toString();
      if (qs === window.location.search.replace(/^\?/, "")) return;
      pushedQueriesRef.current.add(qs);
      router.replace(qs ? `/explore?${qs}` : "/explore", { scroll: false });
    },
    [router]
  );

  const fetchLocations = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await locationService.list(
          {
            search: debouncedSearch.trim() || undefined,
            category_id: categoryId || undefined,
            is_active: true,
            is_verified: true,
            page,
            per_page: 9,
          },
          signal
        );
        setLocations(res.data);
        setMeta(res.meta);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(getErrorMessage(err));
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [debouncedSearch, categoryId, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    syncUrl(debouncedSearch, categoryId, page);
    void fetchLocations(controller.signal);
    return () => controller.abort();
  }, [debouncedSearch, categoryId, page, syncUrl, fetchLocations]);

  const handleCategoryChange = (value: string) => {
    setCategoryId(value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setCategoryId("");
    setPage(1);
  };

  const hasFilters = Boolean(searchInput.trim() || categoryId);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-border/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            Cari Lokasi Isi Ulang
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Temukan titik isi ulang air minum aktif dan terverifikasi di sekitar
            Anda.
          </p>
        </div>

        <Link
          href="/map"
          className={buttonClassName({
            variant: "secondary",
            size: "sm",
            className: "rounded-full px-4",
          })}
        >
          <MapIcon className="h-4 w-4" aria-hidden="true" />
          Buka di Peta
        </Link>
      </div>

      {/* Modern Search & Category Pill Filter Bar */}
      <div className="mt-6 space-y-4 rounded-2xl border border-border/90 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama stasiun atau alamat..."
              aria-label="Cari nama stasiun atau alamat"
              className="rf-control h-11 pr-3 pl-10 text-sm"
            />
          </div>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              leftIcon={<X className="h-3.5 w-3.5" />}
              className="self-start sm:self-auto"
            >
              Reset Filter
            </Button>
          )}
        </div>

        {/* Category Filter Pills */}
        {categories.length > 0 && (
          <div
            role="group"
            aria-label="Filter berdasarkan kategori"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={() => handleCategoryChange("")}
              aria-pressed={categoryId === ""}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                categoryId === ""
                  ? "border-brand bg-brand text-white"
                  : "border-border bg-canvas text-ink-secondary hover:border-brand/40 hover:text-ink"
              )}
            >
              Semua Kategori
            </button>
            {categories.map((cat) => {
              const active = categoryId === String(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(String(cat.id))}
                  aria-pressed={active}
                  className={cn(
                    "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-canvas text-ink-secondary hover:border-brand/40 hover:text-ink"
                  )}
                >
                  {cat.name}
                  {typeof cat.refill_points_count === "number" && (
                    <span
                      className={cn(
                        "ml-1.5 text-[11px]",
                        active ? "text-white/80" : "text-ink-muted"
                      )}
                    >
                      {cat.refill_points_count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Result Count */}
      <div className="mt-5 flex items-center justify-between text-xs font-medium text-ink-muted">
        <span>
          {loading
            ? "Mencari lokasi..."
            : meta
              ? `Menampilkan ${meta.total} lokasi terverifikasi`
              : "Menampilkan daftar lokasi"}
        </span>
      </div>

      {/* Directory Grid */}
      <div className="mt-4">
        {loading ? (
          <SkeletonCardGrid count={6} />
        ) : error ? (
          <ErrorState
            title="Gagal memuat direktori lokasi"
            message={error}
            onRetry={() => void fetchLocations()}
          />
        ) : locations.length === 0 ? (
          <EmptyState
            icon={<MapPinOff className="h-5 w-5" />}
            title="Tidak ada lokasi yang sesuai"
            description={
              hasFilters
                ? "Coba ubah kata kunci pencarian atau pilih kategori lain."
                : "Belum ada lokasi aktif dan terverifikasi yang tersimpan."
            }
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  Tampilkan Semua Lokasi
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {locations.map((loc) => (
                <LocationCard key={loc.id} location={loc} />
              ))}
            </div>

            {meta && (
              <Pagination
                meta={meta}
                onPageChange={(next) => {
                  setPage(next);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="mt-8"
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}

export default function ExplorePage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            <SkeletonCardGrid count={6} />
          </main>
        }
      >
        <ExploreContent />
      </Suspense>
      <Footer />
    </div>
  );
}
