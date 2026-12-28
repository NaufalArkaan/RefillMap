"use client";

import { useEffect, useRef } from "react";
import type { Marker as LeafletMarker } from "leaflet";
import { Marker, useMap } from "react-leaflet";
import type { LatLng } from "@/lib/geo";
import type { RefillPoint } from "@/types";
import { SELECTED_STATION_ICON, STATION_ICON } from "./icons";
import { RefillMapPopup } from "./RefillMapPopup";

const FOCUS_ZOOM = 15;

export function RefillMapMarker({
  location,
  position,
  selected,
  onSelect,
  onDeselect,
}: {
  location: RefillPoint;
  position: LatLng;
  selected: boolean;
  onSelect?: (location: RefillPoint) => void;
  onDeselect?: (location: RefillPoint) => void;
}) {
  const map = useMap();
  const markerRef = useRef<LeafletMarker | null>(null);
  const [lat, lng] = position;

  // Selection from outside the map (e.g. the side list): move there, then open the popup.
  useEffect(() => {
    const marker = markerRef.current;
    // A direct marker click has already opened the popup in view.
    if (!selected || !marker || marker.isPopupOpen()) return;

    const openPopup = () => marker.openPopup();
    // The container may have just become visible (mobile list -> map tab).
    map.invalidateSize({ animate: false });

    const targetZoom = Math.max(map.getZoom(), FOCUS_ZOOM);
    const currentCenter = map.getCenter();
    const alreadyCentered =
      Math.abs(currentCenter.lat - lat) < 1e-5 &&
      Math.abs(currentCenter.lng - lng) < 1e-5 &&
      map.getZoom() === targetZoom;

    if (alreadyCentered) {
      openPopup();
      return;
    }

    // Opening earlier would let the popup's auto-pan cancel this movement.
    map.once("moveend", openPopup);
    map.setView([lat, lng], targetZoom);

    return () => {
      map.off("moveend", openPopup);
    };
  }, [map, selected, lat, lng]);

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={selected ? SELECTED_STATION_ICON : STATION_ICON}
      zIndexOffset={selected ? 1000 : 0}
      title={location.name}
      alt={location.name}
      eventHandlers={{
        click: () => onSelect?.(location),
        popupclose: () => onDeselect?.(location),
      }}
    >
      <RefillMapPopup location={location} />
    </Marker>
  );
}
