"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { DEFAULT_MAP_CENTER } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CoordinatePickerProps } from "./types";

export default function CoordinatePickerCanvas({
  latitude,
  longitude,
  onChange,
  heightClassName = "h-64",
  className,
}: CoordinatePickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      latitude !== null &&
      longitude !== null &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
        ? [latitude, longitude]
        : DEFAULT_MAP_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 13,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      onChangeRef.current({
        latitude: Number(event.latlng.lat.toFixed(7)),
        longitude: Number(event.latlng.lng.toFixed(7)),
      });
    });

    mapRef.current = map;

    const timer = window.setTimeout(() => map.invalidateSize(), 200);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (
      latitude !== null &&
      longitude !== null &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      Math.abs(latitude) <= 90 &&
      Math.abs(longitude) <= 180
    ) {
      const icon = L.divIcon({
        className: "",
        html: `<div class="refillmap-marker-pin is-picker" style="width:28px;height:28px;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
          </svg>
        </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      if (!markerRef.current) {
        const marker = L.marker([latitude, longitude], {
          draggable: true,
          icon,
        }).addTo(map);
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onChangeRef.current({
            latitude: Number(pos.lat.toFixed(7)),
            longitude: Number(pos.lng.toFixed(7)),
          });
        });
        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng([latitude, longitude]);
      }
      map.panTo([latitude, longitude], { animate: true });
    }
  }, [latitude, longitude]);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-md border border-border-strong bg-surface-muted",
        heightClassName,
        className
      )}
    >
      <div ref={containerRef} className="h-full w-full" />
      <p className="pointer-events-none absolute bottom-2 left-2 z-400 rounded bg-white/95 px-2 py-1 text-[11px] font-medium text-ink shadow-xs">
        Klik peta atau geser pin untuk menetapkan koordinat
      </p>
    </div>
  );
}
