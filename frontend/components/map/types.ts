import type { RefillPoint } from "@/types";

/**
 * Shared contract for RefillMap geospatial components.
 *
 * Handoff note for Agent 04 (Farid — Geospatial Developer):
 * Pages consume `RefillMapView` and `CoordinatePicker` through these props so
 * tile layers, marker clustering, custom icons, geolocation logic, or geocoding
 * can be upgraded inside `components/map/` without modifying page layouts.
 */
export interface RefillMapViewProps {
  locations: RefillPoint[];
  selectedId?: number | null;
  onSelectLocation?: (location: RefillPoint) => void;
  center?: [number, number];
  zoom?: number;
  heightClassName?: string;
  showGeolocationButton?: boolean;
  fitBounds?: boolean;
  interactive?: boolean;
  className?: string;
}

export interface CoordinatePickerProps {
  latitude: number | null;
  longitude: number | null;
  onChange: (coords: { latitude: number; longitude: number }) => void;
  heightClassName?: string;
  className?: string;
}
