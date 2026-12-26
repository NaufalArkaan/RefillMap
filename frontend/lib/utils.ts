const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"
).replace(/\/$/, "");

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function resolveMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith("/")) return `${BACKEND_URL}${path}`;
  if (path.startsWith("storage/")) return `${BACKEND_URL}/${path}`;
  return `${BACKEND_URL}/storage/${path}`;
}

export function formatCoordinates(lat: number, lng: number, precision = 5): string {
  return `${Number(lat).toFixed(precision)}, ${Number(lng).toFixed(precision)}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function buildGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function buildOpenStreetMapUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
}

export function stripDemoTag(text: string | null | undefined): {
  clean: string;
  isDemo: boolean;
} {
  if (!text) return { clean: "", isDemo: false };
  const isDemo = text.includes("[Data Demo Pengujian]");
  return {
    clean: text.replace(/\[Data Demo Pengujian\]\s*/g, "").trim(),
    isDemo,
  };
}

export function extractFirstValidationError(
  errors: Record<string, string[]> | undefined,
  field: string
): string | undefined {
  return errors?.[field]?.[0];
}
