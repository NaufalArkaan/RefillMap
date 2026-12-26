"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { LocateFixed, AlertTriangle, MapPin } from "lucide-react";
import Link from "next/link";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { RefillMapViewProps } from "./types";

function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function createPinIcon(isSelected: boolean): L.DivIcon {
  const size = isSelected ? 34 : 28;
  return L.divIcon({
    className: "",
    html: `<div class="refillmap-marker-pin${isSelected ? " is-selected" : ""}" style="width:${size}px;height:${size}px;">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
      </svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export default function RefillMapCanvas({
  locations,
  selectedId = null,
  onSelectLocation,
  center = DEFAULT_MAP_CENTER,
  zoom = DEFAULT_MAP_ZOOM,
  heightClassName = "h-105",
  showGeolocationButton = true,
  fitBounds = true,
  interactive = true,
  className,
}: RefillMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const markersMapRef = useRef<Map<number, L.Marker>>(new Map());
  const tileErrorCountRef = useRef(0);

  const [tileFailed, setTileFailed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
      scrollWheelZoom: interactive,
      dragging: interactive,
      doubleClickZoom: interactive,
      touchZoom: interactive,
    });

    const tileLayer = L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }
    );

    tileLayer.on("tileerror", () => {
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current >= 4) {
        setTileFailed(true);
      }
    });

    tileLayer.on("tileload", () => {
      tileErrorCountRef.current = 0;
      setTileFailed(false);
    });

    const markersMap = markersMapRef.current;

    tileLayer.addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      userLayerRef.current = null;
      markersMap.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep map size accurate on container layout shifts
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const timer = window.setTimeout(() => map.invalidateSize(), 180);
    return () => window.clearTimeout(timer);
  }, [heightClassName]);

  // Update markers whenever locations or selectedId change
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markersMapRef.current.clear();

    const validCoords: Array<[number, number]> = [];

    locations.forEach((loc) => {
      const lat = Number(loc.latitude);
      const lng = Number(loc.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      validCoords.push([lat, lng]);
      const isSelected = loc.id === selectedId;
      const marker = L.marker([lat, lng], {
        icon: createPinIcon(isSelected),
        title: loc.name,
      });

      const categoryLabel = escapeHtml(loc.category?.name || "Refill Station");
      const nameLabel = escapeHtml(loc.name);
      const addressLabel = escapeHtml(loc.address);
      const hoursLabel = escapeHtml(loc.operating_hours || "Jam belum tercantum");

      const popupHtml = `
        <div style="padding:12px 14px; font-family: inherit;">
          <div style="font-size:10px; font-weight:700; letter-spacing:0.05em; text-transform:uppercase; color:#2d6a4f;">${categoryLabel}</div>
          <div style="margin-top:3px; font-size:14px; font-weight:600; color:#1c1f1d; line-height:1.3;">${nameLabel}</div>
          <div style="margin-top:6px; font-size:12px; color:#4f5652; line-height:1.4;">${addressLabel}</div>
          <div style="margin-top:6px; font-size:11px; color:#6c736e;">Jam: ${hoursLabel}</div>
          <a href="/locations/${loc.id}" style="display:inline-flex; align-items:center; gap:4px; margin-top:10px; padding:5px 10px; background:#1b4332; color:#ffffff; border-radius:5px; font-size:11px; font-weight:600; text-decoration:none;">
            Lihat Detail →
          </a>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on("click", () => {
        onSelectLocation?.(loc);
      });

      marker.addTo(layer);
      markersMapRef.current.set(loc.id, marker);
    });

    if (selectedId && markersMapRef.current.has(selectedId)) {
      const targetMarker = markersMapRef.current.get(selectedId);
      if (targetMarker) {
        map.panTo(targetMarker.getLatLng(), { animate: true });
        targetMarker.openPopup();
      }
    } else if (fitBounds && validCoords.length > 1) {
      map.fitBounds(L.latLngBounds(validCoords), { padding: [36, 36], maxZoom: 15 });
    } else if (validCoords.length === 1) {
      map.setView(validCoords[0], Math.max(zoom, 15));
    }
  }, [locations, selectedId, onSelectLocation, fitBounds, zoom]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGeoMessage("Peramban Anda tidak mendukung fitur lokasi.");
      return;
    }

    setLocating(true);
    setGeoMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const map = mapRef.current;
        const userLayer = userLayerRef.current;
        if (map && userLayer) {
          userLayer.clearLayers();
          L.marker([latitude, longitude], {
            icon: L.divIcon({
              className: "",
              html: `<div class="refillmap-user-dot" title="Posisi Anda"></div>`,
              iconSize: [16, 16],
              iconAnchor: [8, 8],
            }),
          })
            .bindPopup(
              `<div style="padding:10px 12px;font-size:12px;font-weight:600;color:#1d5b79;">Posisi Anda saat ini</div>`
            )
            .addTo(userLayer);

          map.setView([latitude, longitude], 15, { animate: true });
        }
        setLocating(false);
      },
      () => {
        setGeoMessage(
          "Izin lokasi ditolak atau tidak tersedia. Anda tetap dapat menelusuri peta secara manual."
        );
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-lg border border-border bg-[#ebe8e0]",
        heightClassName,
        className
      )}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Peta interaktif lokasi isi ulang air minum"
      />

      {showGeolocationButton && interactive && (
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          title="Pusatkan ke lokasi saya"
          aria-label="Pusatkan ke lokasi saya"
          className="absolute top-3 right-3 z-400 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border-strong bg-white px-2.5 py-2 text-xs font-medium text-ink shadow-sm transition-colors hover:bg-surface-muted disabled:opacity-60"
        >
          <LocateFixed className={cn("h-4 w-4 text-brand", locating && "animate-pulse")} />
          <span className="hidden sm:inline">Lokasi Saya</span>
        </button>
      )}

      {geoMessage && (
        <div
          role="status"
          className="absolute bottom-8 left-3 right-3 z-400 max-w-sm rounded-md border border-amber-border bg-white/95 px-3 py-2 text-xs text-ink shadow-sm"
        >
          {geoMessage}
        </div>
      )}

      {tileFailed && (
        <div className="absolute inset-0 z-450 flex flex-col items-center justify-center bg-canvas/95 p-6 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-soft text-amber">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <p className="font-display text-base font-semibold text-ink">
            Peta OpenStreetMap tidak dapat dimuat
          </p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-secondary">
            Periksa koneksi internet Anda. Daftar lokasi isi ulang tetap dapat
            diakses melalui tampilan direktori.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {locations.slice(0, 3).map((loc) => (
              <Link
                key={loc.id}
                href={`/locations/${loc.id}`}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2.5 py-1.5 text-xs font-medium text-brand hover:border-brand"
              >
                <MapPin className="h-3 w-3" />
                {loc.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
