import type { RefillPoint } from "@/types";

/**
 * Contract between pages and the map components. Pages only use `RefillMapView`
 * and `CoordinatePicker`; everything else in `components/map/` is internal.
 * See docs/MAP_INTEGRATION.md.
 */
export interface RefillMapViewProps {
  locations: RefillPoint[];
  selectedId?: number | null;
  onSelectLocation?: (location: RefillPoint) => void;
  /** Called when a location's popup closes. */
  onDeselectLocation?: (location: RefillPoint) => void;
  center?: [number, number];
  zoom?: number;
  heightClassName?: string;
  showGeolocationButton?: boolean;
  fitBounds?: boolean;
  interactive?: boolean;
  isLoading?: boolean;
  /** Message shown on the map when the locations request failed. */
  error?: string | null;
  onRetry?: () => void;
  className?: string;
}

export interface CoordinatePickerProps {
  latitude: number | null;
  longitude: number | null;
  onChange: (coords: { latitude: number; longitude: number }) => void;
  heightClassName?: string;
  className?: string;
}
