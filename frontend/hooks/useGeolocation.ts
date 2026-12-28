"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LatLng } from "@/lib/geo";

export interface UserPosition {
  coords: LatLng;
  accuracy: number;
}

const MANUAL_HINT = "Anda tetap dapat menelusuri peta secara manual.";

function describeError(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return `Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan peramban bila ingin mencoba lagi. ${MANUAL_HINT}`;
    case error.TIMEOUT:
      return `Pencarian posisi terlalu lama. Coba lagi di area dengan sinyal lebih baik. ${MANUAL_HINT}`;
    default:
      return `Posisi Anda tidak tersedia saat ini. ${MANUAL_HINT}`;
  }
}

/** Only touches the Geolocation API when `locate` is called, so the browser prompt follows a user action. */
export function useGeolocation() {
  const [position, setPosition] = useState<UserPosition | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const locate = useCallback(() => {
    if (!window.isSecureContext) {
      setError(`Fitur lokasi memerlukan koneksi HTTPS. ${MANUAL_HINT}`);
      return;
    }
    if (!navigator.geolocation) {
      setError(`Peramban Anda tidak mendukung fitur lokasi. ${MANUAL_HINT}`);
      return;
    }

    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!mountedRef.current) return;
        setPosition({
          coords: [coords.latitude, coords.longitude],
          accuracy: coords.accuracy,
        });
        setLocating(false);
      },
      (err) => {
        if (!mountedRef.current) return;
        setError(describeError(err));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
    );
  }, []);

  const dismissError = useCallback(() => setError(null), []);

  return { position, locating, error, locate, dismissError };
}
