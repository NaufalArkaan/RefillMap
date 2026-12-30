"use client";

import { useEffect } from "react";
import { Circle, Marker, Popup, useMap } from "react-leaflet";
import type { UserPosition } from "@/hooks/useGeolocation";
import { USER_ICON } from "./icons";

export function UserLocation({ position }: { position: UserPosition }) {
  const map = useMap();

  // `position` is a new object per request, so pressing the button again recenters.
  useEffect(() => {
    map.setView(position.coords, Math.max(map.getZoom(), 15));
  }, [map, position]);

  return (
    <>
      <Circle
        center={position.coords}
        radius={position.accuracy}
        interactive={false}
        pathOptions={{ color: "#0284c7", weight: 1.5, fillOpacity: 0.12 }}
      />
      <Marker position={position.coords} icon={USER_ICON} alt="Posisi Anda">
        <Popup minWidth={150}>
          <div className="px-3.5 py-3 pr-7 text-xs font-semibold text-water">
            Posisi Anda saat ini
            <div className="mt-0.5 font-normal text-ink-muted">
              Akurasi ± {Math.round(position.accuracy)} m
            </div>
          </div>
        </Popup>
      </Marker>
    </>
  );
}
