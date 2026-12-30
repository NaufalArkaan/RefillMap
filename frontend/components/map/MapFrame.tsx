"use client";

import type { ReactNode } from "react";
import { Map as MapIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RefillPoint } from "@/types";
import { MapErrorBoundary } from "./MapErrorBoundary";
import { MapFallback } from "./MapFallback";

/** Bordered box shared by every map: sizing, stacking, and crash containment. */
export function MapFrame({
  label,
  heightClassName,
  className,
  locations,
  children,
}: {
  label: string;
  heightClassName: string;
  className?: string;
  locations?: RefillPoint[];
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      className={cn(
        "relative isolate w-full overflow-hidden rounded-xl border border-border bg-surface-muted",
        heightClassName,
        className
      )}
    >
      <MapErrorBoundary
        fallback={
          <MapFallback
            message="Komponen peta gagal dijalankan. Muat ulang halaman untuk mencoba kembali."
            locations={locations}
            onRetry={() => window.location.reload()}
          />
        }
      >
        {children}
      </MapErrorBoundary>
    </div>
  );
}

export function MapLoading() {
  return (
    <div
      role="status"
      className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-muted"
    >
      <MapIcon className="h-6 w-6 animate-pulse text-brand/60" aria-hidden="true" />
      <p className="text-xs">Menyiapkan peta...</p>
    </div>
  );
}
