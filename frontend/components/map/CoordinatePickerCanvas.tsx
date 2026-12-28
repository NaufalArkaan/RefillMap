"use client";

import { useEffect } from "react";
import type { LatLng as LeafletLatLng, Marker as LeafletMarker } from "leaflet";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { DEFAULT_MAP_CENTER } from "@/lib/constants";
import { parseLatLng, roundCoordinate } from "@/lib/geo";
import { BaseMap } from "./BaseMap";
import { PICKER_ICON } from "./icons";
import { MapFallback } from "./MapFallback";
import type { CoordinatePickerProps } from "./types";

function PickerMarker({ latitude, longitude, onChange }: CoordinatePickerProps) {
  const map = useMap();
  const position = parseLatLng(latitude, longitude);
  const [lat, lng] = position ?? [null, null];

  const emit = (point: LeafletLatLng) => {
    // Dragging the world past the antimeridian yields longitudes beyond ±180.
    const wrapped = point.wrap();
    onChange({
      latitude: roundCoordinate(wrapped.lat),
      longitude: roundCoordinate(wrapped.lng),
    });
  };

  useMapEvents({ click: (event) => emit(event.latlng) });

  // Follow manually typed coordinates, but stay still for clicks and drags already in view.
  useEffect(() => {
    if (lat === null || lng === null) return;
    if (!map.getBounds().contains([lat, lng])) map.setView([lat, lng]);
  }, [map, lat, lng]);

  if (!position) return null;

  return (
    <Marker
      position={position}
      icon={PICKER_ICON}
      draggable
      alt="Pin koordinat terpilih"
      eventHandlers={{
        dragend: (event) => emit((event.target as LeafletMarker).getLatLng()),
      }}
    />
  );
}

export default function CoordinatePickerCanvas(props: CoordinatePickerProps) {
  return (
    <BaseMap
      center={parseLatLng(props.latitude, props.longitude) ?? DEFAULT_MAP_CENTER}
      zoom={14}
      renderFallback={(retry) => (
        <MapFallback
          message="Tile OpenStreetMap gagal dimuat. Anda tetap dapat mengisi latitude dan longitude secara manual."
          onRetry={retry}
        />
      )}
    >
      <PickerMarker {...props} />
    </BaseMap>
  );
}
