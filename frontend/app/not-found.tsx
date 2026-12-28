import Link from "next/link";
import { ArrowLeft, MapPinOff } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { buttonClassName } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
          <MapPinOff className="h-5 w-5" />
        </div>
        <p className="font-mono text-xs font-medium text-ink-muted">404</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-ink">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          Tautan yang Anda buka mungkin sudah berpindah atau tidak tersedia.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link
            href="/"
            className={buttonClassName({ variant: "primary", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Ke Beranda
          </Link>
          <Link
            href="/explore"
            className={buttonClassName({ variant: "outline", size: "sm" })}
          >
            Jelajahi Lokasi
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
