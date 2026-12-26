"use client";

import dynamic from "next/dynamic";
import { Map as MapIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RefillMapViewProps } from "./types";

const DynamicRefillMapCanvas = dynamic(() => import("./RefillMapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-75 w-full flex-col items-center justify-center gap-2 rounded-lg border border-border bg-surface-muted text-ink-muted">
      <MapIcon className="h-6 w-6 animate-pulse text-brand/60" />
      <p className="text-xs">Menyiapkan peta interaktif...</p>
    </div>
  ),
});

export function RefillMapView(props: RefillMapViewProps) {
  return (
    <div className={cn("w-full", props.heightClassName || "h-105")}>
      <DynamicRefillMapCanvas {...props} />
    </div>
  );
}
