"use client";

import dynamic from "next/dynamic";
import type { CoordinatePickerProps } from "./types";

const DynamicCoordinatePickerCanvas = dynamic(
  () => import("./CoordinatePickerCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 items-center justify-center rounded-md border border-border bg-surface-muted text-xs text-ink-muted">
        Memuat pemilih koordinat...
      </div>
    ),
  }
);

export function CoordinatePicker(props: CoordinatePickerProps) {
  return <DynamicCoordinatePickerCanvas {...props} />;
}
