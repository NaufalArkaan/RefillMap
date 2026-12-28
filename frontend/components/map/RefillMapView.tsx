"use client";

import dynamic from "next/dynamic";
import { MapFrame, MapLoading } from "./MapFrame";
import type { RefillMapViewProps } from "./types";

// Leaflet reads `window` on import, so it must never be evaluated on the server.
const RefillMapCanvas = dynamic(() => import("./RefillMapCanvas"), {
  ssr: false,
  loading: MapLoading,
});

export function RefillMapView({
  heightClassName = "h-105",
  className,
  ...props
}: RefillMapViewProps) {
  return (
    <MapFrame
      label="Peta lokasi isi ulang air minum"
      heightClassName={heightClassName}
      className={className}
      locations={props.locations}
    >
      <RefillMapCanvas {...props} />
    </MapFrame>
  );
}
