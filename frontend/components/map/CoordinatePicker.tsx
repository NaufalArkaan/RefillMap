"use client";

import dynamic from "next/dynamic";
import { MapFrame, MapLoading } from "./MapFrame";
import type { CoordinatePickerProps } from "./types";

const CoordinatePickerCanvas = dynamic(() => import("./CoordinatePickerCanvas"), {
  ssr: false,
  loading: MapLoading,
});

export function CoordinatePicker({
  heightClassName = "h-64",
  className,
  ...props
}: CoordinatePickerProps) {
  return (
    <div className={className}>
      <MapFrame label="Pemilih koordinat lokasi" heightClassName={heightClassName}>
        <CoordinatePickerCanvas {...props} />
      </MapFrame>
      <p className="mt-1.5 text-xs text-ink-muted">
        Klik peta untuk menaruh pin, lalu geser pin untuk menyesuaikan.
      </p>
    </div>
  );
}
