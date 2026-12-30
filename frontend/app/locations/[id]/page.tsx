"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Flag,
  MapPin,
  Navigation,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { buttonClassName } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody } from "@/components/ui/Card";
import { ErrorState, LoadingBlock } from "@/components/ui/States";
import { CategoryIllustration } from "@/components/locations/CategoryIllustration";
import { RefillMapView } from "@/components/map/RefillMapView";
import { useToast } from "@/contexts/ToastContext";
import { locationService } from "@/services/location.service";
import { getErrorMessage } from "@/services/api";
import { FACILITY_LABELS } from "@/lib/constants";
import {
  buildGoogleMapsDirectionsUrl,
  buildOpenStreetMapUrl,
  formatCoordinates,
  resolveMediaUrl,
  stripDemoTag,
} from "@/lib/utils";
import type { RefillPoint } from "@/types";

export default function LocationDetailPage() {
  const params = useParams<{ id: string }>();
  const toast = useToast();
  const [location, setLocation] = useState<RefillPoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [imageError, setImageError] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const loadLocation = useCallback(
    async (signal?: AbortSignal) => {
      if (!params?.id) return;
      setLoading(true);
      setError(null);
      setImageError(false);
      try {
        const res = await locationService.getById(params.id, signal);
        setLocation(res.data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(getErrorMessage(err));
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [params?.id]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadLocation(controller.signal);
    return () => controller.abort();
  }, [loadLocation]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyCoords = async () => {
    if (!location) return;
    const text = `${location.latitude}, ${location.longitude}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Koordinat disalin", text);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin koordinat");
    }
  };

  const imageUrl =
    location && !imageError ? resolveMediaUrl(location.image) : null;
  const descMeta = stripDemoTag(location?.description);
  const facilities = Array.isArray(location?.facilities)
    ? location.facilities
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Direktori
          </Link>
        </div>

        {loading ? (
          <LoadingBlock label="Memuat detail lokasi..." />
        ) : error || !location ? (
          <ErrorState
            title="Lokasi tidak ditemukan"
            message={
              error ||
              "Lokasi ini tidak tersedia atau belum diverifikasi untuk publik."
            }
            onRetry={() => void loadLocation()}
            action={
              <Link
                href="/explore"
                className={buttonClassName({ variant: "primary", size: "sm" })}
              >
                Lihat Lokasi Lain
              </Link>
            }
          />
        ) : (
          <div className="grid gap-7 lg:grid-cols-12">
            {/* Main Column */}
            <div className="space-y-6 lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-border/90 bg-white">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt={location.name}
                    onError={() => setImageError(true)}
                    className="h-64 w-full object-cover sm:h-80"
                  />
                ) : (
                  <div className="h-56 w-full sm:h-64">
                    <CategoryIllustration
                      categorySlug={location.category?.slug}
                      categoryName={location.category?.name}
                    />
                  </div>
                )}

                <div className="p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand">
                      {location.category?.name || "Refill Station"}
                    </Badge>
                    {location.is_verified && (
                      <Badge variant="water">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Terverifikasi
                      </Badge>
                    )}
                    {descMeta.isDemo && (
                      <Badge variant="neutral">Data Demo</Badge>
                    )}
                  </div>

                  <h1 className="mt-3.5 font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
                    {location.name}
                  </h1>

                  <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-ink-secondary">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <span>{location.address}</span>
                  </p>

                  {descMeta.clean && (
                    <div className="mt-5 border-t border-border/80 pt-5">
                      <h2 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                        Deskripsi
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                        {descMeta.clean}
                      </p>
                    </div>
                  )}

                  <div className="mt-5 border-t border-border/80 pt-5">
                    <h2 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                      Fasilitas Tersedia
                    </h2>
                    {facilities.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {facilities.map((facility) => (
                          <span
                            key={facility}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas px-3 py-1 text-xs font-medium text-ink"
                          >
                            <Check
                              className="h-3.5 w-3.5 text-brand"
                              aria-hidden="true"
                            />
                            {FACILITY_LABELS[facility] || facility}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-ink-muted">
                        Informasi fasilitas belum ditambahkan.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Report Prompt */}
              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border/90 bg-white p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-sm font-bold text-ink">
                    Ada kendala di lokasi ini?
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Bantu perbarui informasi bila fasilitas rusak, tutup, atau
                    air habis.
                  </p>
                </div>
                <Link
                  href={`/reports/create?refill_point_id=${location.id}`}
                  className={buttonClassName({
                    variant: "outline",
                    size: "sm",
                    className: "rounded-full px-4",
                  })}
                >
                  <Flag className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                  Laporkan Kondisi
                </Link>
              </div>
            </div>

            {/* Sidebar Column */}
            <aside className="space-y-5 lg:col-span-5">
              <Card>
                <CardBody className="space-y-4">
                  <div>
                    <h2 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                      Jam Operasional
                    </h2>
                    <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-ink">
                      <Clock className="h-4 w-4 text-brand" aria-hidden="true" />
                      {location.operating_hours || "Belum tercantum"}
                    </p>
                  </div>

                  <div className="border-t border-border/80 pt-4">
                    <h2 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                      Koordinat Lokasi
                    </h2>
                    <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-3 py-2">
                      <span className="font-mono text-xs text-ink">
                        {formatCoordinates(
                          location.latitude,
                          location.longitude,
                          6
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCoords}
                        aria-label="Salin koordinat"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-brand hover:bg-brand-soft"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Disalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            Salin
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 border-t border-border/80 pt-4">
                    <a
                      href={buildGoogleMapsDirectionsUrl(
                        location.latitude,
                        location.longitude
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className={buttonClassName({
                        variant: "primary",
                        className: "w-full",
                      })}
                    >
                      <Navigation className="h-4 w-4" aria-hidden="true" />
                      Arahkan via Google Maps
                    </a>
                    <a
                      href={buildOpenStreetMapUrl(
                        location.latitude,
                        location.longitude
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className={buttonClassName({
                        variant: "outline",
                        size: "sm",
                        className: "w-full",
                      })}
                    >
                      Lihat di OpenStreetMap
                      <ExternalLink
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </CardBody>
              </Card>

              <div className="overflow-hidden rounded-2xl border border-border/90 bg-white p-2">
                <RefillMapView
                  locations={[location]}
                  selectedId={location.id}
                  center={[location.latitude, location.longitude]}
                  zoom={16}
                  heightClassName="h-64"
                  fitBounds={false}
                  showGeolocationButton={true}
                />
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
