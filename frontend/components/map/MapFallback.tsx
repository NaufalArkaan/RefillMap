import Link from "next/link";
import { AlertTriangle, MapPin, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { RefillPoint } from "@/types";

export function MapFallback({
  message,
  locations = [],
  onRetry,
}: {
  message: string;
  locations?: RefillPoint[];
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="thin-scroll absolute inset-0 z-450 overflow-y-auto bg-canvas"
    >
      <div className="flex min-h-full flex-col items-center justify-center p-4 text-center">
        <AlertTriangle className="h-6 w-6 shrink-0 text-amber" aria-hidden="true" />
        <p className="mt-2 font-display text-base font-semibold text-ink">
          Layanan peta tidak tersedia
        </p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-secondary">
          {message}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={onRetry}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Coba Lagi
        </Button>
        {locations.length > 0 && (
          <ul
            aria-label="Daftar lokasi"
            className="mt-4 w-full max-w-sm divide-y divide-border rounded-md border border-border bg-white text-left"
          >
            {locations.map((loc) => (
              <li key={loc.id}>
                <Link
                  href={`/locations/${loc.id}`}
                  className="flex items-start gap-2 px-3 py-2.5 hover:bg-surface-muted/60"
                >
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-ink">
                      {loc.name}
                    </span>
                    <span className="block truncate text-[11px] text-ink-muted">
                      {loc.address}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
