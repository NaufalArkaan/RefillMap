export type LatLng = [latitude: number, longitude: number];

function parseAxis(value: unknown, limit: number): number | null {
  // Number("") and Number(null) are 0, which would silently become a real place.
  if (typeof value === "string" ? value.trim() === "" : typeof value !== "number") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && Math.abs(parsed) <= limit ? parsed : null;
}

export function parseLatitude(value: unknown): number | null {
  return parseAxis(value, 90);
}

export function parseLongitude(value: unknown): number | null {
  return parseAxis(value, 180);
}

/** Returns a usable coordinate pair, or null when either axis is missing or out of range. */
export function parseLatLng(latitude: unknown, longitude: unknown): LatLng | null {
  const lat = parseLatitude(latitude);
  const lng = parseLongitude(longitude);
  return lat === null || lng === null ? null : [lat, lng];
}

/** Rounds to the DECIMAL(10,7) precision used by `refill_points`. */
export function roundCoordinate(value: number): number {
  return Number(value.toFixed(7));
}
