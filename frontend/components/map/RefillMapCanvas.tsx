"use client";

import { useEffect, useMemo } from "react";
import { Loader2, LocateFixed, X } from "lucide-react";
import { useMap } from "react-leaflet";
import { useGeolocation } from "@/hooks/useGeolocation";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from "@/lib/constants";
import { parseLatLng, type LatLng } from "@/lib/geo";
import type { RefillPoint } from "@/types";
import { BaseMap } from "./BaseMap";
import { MapFallback } from "./MapFallback";
import { RefillMapMarker } from "./RefillMapMarker";
import { UserLocation } from "./UserLocation";
import type { RefillMapViewProps } from "./types";

interface PlottedLocation {
  location: RefillPoint;
  position: LatLng;
}

function FitBounds({ plotted, paused }: { plotted: PlottedLocation[]; paused: boolean }) {
  const map = useMap();

  // Refit only when the result set changes; selecting or closing a popup must not move the map.
  useEffect(() => {
    if (paused || plotted.length === 0) return;
    map.fitBounds(
      plotted.map((item) => item.position),
      { padding: [36, 36], maxZoom: 15 }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, plotted]);

  return null;
}

export default function RefillMapCanvas({
  locations,
  selectedId = null,
  onSelectLocation,
  onDeselectLocation,
  center = DEFAULT_MAP_CENTER,
  zoom = DEFAULT_MAP_ZOOM,
  showGeolocationButton = true,
  fitBounds = true,
  interactive = true,
  isLoading = false,
  error = null,
  onRetry,
}: RefillMapViewProps) {
  const { position, locating, error: geoError, locate, dismissError } = useGeolocation();

  const plotted = useMemo(
    () =>
      locations.flatMap((location): PlottedLocation[] => {
        const coords = parseLatLng(location.latitude, location.longitude);
        return coords ? [{ location, position: coords }] : [];
      }),
    [locations]
  );
  const invalidCount = locations.length - plotted.length;
  const selectionVisible = plotted.some((item) => item.location.id === selectedId);

  let status: string | null = null;
  if (isLoading) status = "Memuat lokasi...";
  else if (error) status = error;
  else if (locations.length === 0) status = "Tidak ada lokasi untuk ditampilkan.";
  else if (invalidCount > 0)
    status = `${invalidCount} lokasi tidak tampil karena koordinatnya tidak valid.`;

  return (
    <>
      <BaseMap
        center={parseLatLng(center[0], center[1]) ?? DEFAULT_MAP_CENTER}
        zoom={zoom}
        interactive={interactive}
        renderFallback={(retry) => (
          <MapFallback
            message="Tile OpenStreetMap gagal dimuat. Periksa koneksi internet Anda, lalu coba lagi. Data lokasi tetap dapat dibuka."
            // A single-location map already sits on that location's own page.
            locations={locations.length > 1 ? locations : []}
            onRetry={retry}
          />
        )}
      >
        {fitBounds && <FitBounds plotted={plotted} paused={selectionVisible} />}
        {plotted.map((item) => (
          <RefillMapMarker
            key={item.location.id}
            location={item.location}
            position={item.position}
            selected={item.location.id === selectedId}
            onSelect={onSelectLocation}
            onDeselect={onDeselectLocation}
          />
        ))}
        {position && <UserLocation position={position} />}
      </BaseMap>

      {status && (
        <div
          role="status"
          className="absolute top-3 left-3 z-400 flex max-w-[calc(100%-5rem)] items-center gap-2 rounded-md border border-border-strong bg-white px-2.5 py-2 text-xs text-ink shadow-sm sm:max-w-xs"
        >
          {isLoading && (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-brand" aria-hidden="true" />
          )}
          <span>{status}</span>
          {!isLoading && error && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="shrink-0 cursor-pointer font-semibold text-brand underline"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}

      {showGeolocationButton && interactive && (
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          aria-label="Pusatkan ke lokasi saya"
          className="absolute top-3 right-3 z-400 inline-flex h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border-strong bg-white px-2.5 text-xs font-medium text-ink shadow-sm transition-colors hover:bg-surface-muted disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
          ) : (
            <LocateFixed className="h-4 w-4 text-brand" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">
            {locating ? "Mencari..." : "Lokasi Saya"}
          </span>
        </button>
      )}

      {geoError && (
        <div
          role="alert"
          className="absolute right-16 bottom-7 left-3 z-400 flex max-w-sm items-start gap-2 rounded-md border border-amber-border bg-white px-3 py-2 text-xs leading-relaxed text-ink shadow-sm"
        >
          <span className="flex-1">{geoError}</span>
          <button
            type="button"
            onClick={dismissError}
            aria-label="Tutup pesan lokasi"
            className="-m-1 cursor-pointer rounded p-1 text-ink-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
