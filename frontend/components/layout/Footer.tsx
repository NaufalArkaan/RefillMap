import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#063B38] text-[#D2EAE6]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-white"
            >
              <BrandMark tone="light" className="h-7 w-7" />
              <span className="font-display text-lg font-bold tracking-tight">
                RefillMap
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#B2D8D2]">
              Direktori titik isi ulang air minum terverifikasi untuk membantu
              masyarakat mengurangi sampah botol plastik sekali pakai setiap
              hari.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-[#5EEAD4] uppercase">
                Navigasi
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link
                    href="/"
                    className="text-[#C8E4E0] transition-colors hover:text-white"
                  >
                    Beranda
                  </Link>
                </li>
                <li>
                  <Link
                    href="/explore"
                    className="text-[#C8E4E0] transition-colors hover:text-white"
                  >
                    Cari Lokasi
                  </Link>
                </li>
                <li>
                  <Link
                    href="/map"
                    className="text-[#C8E4E0] transition-colors hover:text-white"
                  >
                    Peta Interaktif
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-[#5EEAD4] uppercase">
                Kontribusi
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link
                    href="/reports/create"
                    className="text-[#C8E4E0] transition-colors hover:text-white"
                  >
                    Laporkan Kondisi
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="text-[#C8E4E0] transition-colors hover:text-white"
                  >
                    Masuk Akun
                  </Link>
                </li>
                <li>
                  <Link
                    href="/register"
                    className="text-[#C8E4E0] transition-colors hover:text-white"
                  >
                    Daftar Akun
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-xs font-semibold tracking-wider text-[#5EEAD4] uppercase">
                Sumber Peta
              </h3>
              <p className="mt-3.5 text-xs leading-relaxed text-[#A3CFC8]">
                Peta interaktif didukung oleh kontributor{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#5EEAD4] underline decoration-[#5EEAD4]/40 underline-offset-2 hover:text-white"
                >
                  OpenStreetMap
                </a>{" "}
                dan REST API RefillMap.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-xs text-[#91C2BB] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} RefillMap. Semua hak dilindungi.</p>
          <p>Air minum bersih untuk bersama, plastik sekali pakai berkurang.</p>
        </div>
      </div>
    </footer>
  );
}
