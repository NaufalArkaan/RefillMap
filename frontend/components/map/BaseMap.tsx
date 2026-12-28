"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { TileLayer as LeafletTileLayer } from "leaflet";
import { MapContainer, TileLayer, ZoomControl, useMap } from "react-leaflet";
import type { LatLng } from "@/lib/geo";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

/** Keeps Leaflet's cached size correct inside tabs, modals, and responsive layouts. */
function ResizeHandler() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      // Skip display:none, otherwise the map would forget its last usable size.
      if (container.clientWidth > 0 && container.clientHeight > 0) {
        map.invalidateSize({ animate: false });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  return null;
}

interface BaseMapProps {
  center: LatLng;
  zoom: number;
  interactive?: boolean;
  children?: ReactNode;
  /** Rendered over the map when no tile in the current view could be loaded. */
  renderFallback: (retry: () => void) => ReactNode;
}

export function BaseMap({
  center,
  zoom,
  interactive = true,
  children,
  renderFallback,
}: BaseMapProps) {
  const layerRef = useRef<LeafletTileLayer | null>(null);
  const batchRef = useRef({ loaded: 0, failed: 0 });
  const [tilesFailed, setTilesFailed] = useState(false);

  const retry = () => {
    batchRef.current = { loaded: 0, failed: 0 };
    setTilesFailed(false);
    layerRef.current?.redraw();
  };

  return (
    <>
      <MapContainer
        center={center}
        zoom={zoom}
        zoomControl={false}
        scrollWheelZoom={interactive}
        dragging={interactive}
        doubleClickZoom={interactive}
        touchZoom={interactive}
        keyboard={interactive}
        className="h-full w-full"
      >
        <TileLayer
          ref={layerRef}
          url={TILE_URL}
          attribution={TILE_ATTRIBUTION}
          maxZoom={19}
          eventHandlers={{
            loading: () => {
              batchRef.current = { loaded: 0, failed: 0 };
            },
            tileload: () => {
              batchRef.current.loaded += 1;
              setTilesFailed(false);
            },
            tileerror: () => {
              batchRef.current.failed += 1;
            },
            load: () => {
              const { loaded, failed } = batchRef.current;
              if (loaded === 0 && failed > 0) setTilesFailed(true);
            },
          }}
        />
        {interactive && (
          <ZoomControl
            position="bottomright"
            zoomInTitle="Perbesar peta"
            zoomOutTitle="Perkecil peta"
          />
        )}
        <ResizeHandler />
        {children}
      </MapContainer>
      {tilesFailed && renderFallback(retry)}
    </>
  );
}
