"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, ShieldAlert } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ErrorState, LoadingBlock } from "@/components/ui/States";
import { buttonClassName } from "@/components/ui/Button";
import { Navbar } from "./Navbar";

export function RouteGuard({
  requireAdmin = false,
  children,
}: {
  requireAdmin?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { isLoading, authError, isAuthenticated, isAdmin, refreshUser } = useAuth();
  const [nextPath, setNextPath] = useState(pathname || "/dashboard");

  useEffect(() => {
    const query = window.location.search || "";
    setNextPath(`${pathname || "/dashboard"}${query}`);
  }, [pathname]);

  const loginHref =
    nextPath && nextPath.startsWith("/")
      ? `/login?next=${encodeURIComponent(nextPath)}`
      : "/login";

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
          <LoadingBlock label="Memverifikasi sesi akun..." className="w-full" />
        </main>
      </div>
    );
  }

  if (authError && !isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar />
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16">
          <ErrorState
            title="Koneksi ke Server Terputus"
            message={authError}
            onRetry={() => void refreshUser()}
            className="w-full"
            action={
              <Link
                href="/explore"
                className={buttonClassName({ variant: "outline", size: "sm" })}
              >
                Kembali ke Direktori
              </Link>
            }
          />
        </main>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar />
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16">
          <div className="w-full rounded-2xl border border-border bg-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-bold text-ink">
              Masuk untuk Melanjutkan
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Halaman ini memerlukan akun RefillMap yang aktif. Silakan masuk
              terlebih dahulu atau buat akun baru.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link href={loginHref} className={buttonClassName({ variant: "primary" })}>
                Masuk
              </Link>
              <Link href="/register" className={buttonClassName({ variant: "outline" })}>
                Daftar Akun
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar />
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16">
          <div className="w-full rounded-2xl border border-danger-border bg-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-bold text-ink">
              Akses Terbatas untuk Admin
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Akun Anda tidak memiliki hak administrator untuk mengelola halaman
              ini. Kembali ke dasbor pengguna atau jelajahi direktori.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link href="/dashboard" className={buttonClassName({ variant: "primary" })}>
                Dasbor Pengguna
              </Link>
              <Link href="/explore" className={buttonClassName({ variant: "outline" })}>
                Jelajahi Lokasi
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return <>{children}</>;
}
