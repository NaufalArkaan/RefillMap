"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Lock, ShieldAlert } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { LoadingBlock } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { Navbar } from "./Navbar";

export function RouteGuard({
  requireAdmin = false,
  children,
}: {
  requireAdmin?: boolean;
  children: ReactNode;
}) {
  const { isLoading, isAuthenticated, isAdmin } = useAuth();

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

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar />
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16">
          <div className="w-full rounded-lg border border-border bg-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-ink">
              Masuk untuk Melanjutkan
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Halaman ini memerlukan akun RefillMap yang aktif. Silakan masuk
              terlebih dahulu atau buat akun baru.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link href="/login">
                <Button variant="primary">Masuk</Button>
              </Link>
              <Link href="/register">
                <Button variant="outline">Daftar Akun</Button>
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
          <div className="w-full rounded-lg border border-danger-border bg-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-ink">
              Akses Terbatas untuk Admin
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Akun Anda tidak memiliki hak administrator untuk mengelola halaman
              ini. Kembali ke dasbor pengguna atau jelajahi direktori.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link href="/dashboard">
                <Button variant="primary">Dasbor Pengguna</Button>
              </Link>
              <Link href="/explore">
                <Button variant="outline">Jelajahi Lokasi</Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return <>{children}</>;
}
