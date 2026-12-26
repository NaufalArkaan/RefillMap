import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";

export function Footer() {
  return (
    <footer className="border-t border-brand-hover bg-brand text-[#e8efe9]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <BrandMark tone="light" className="h-7 w-7" />
              <span className="font-display text-xl font-semibold tracking-tight">
                RefillMap
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#c6d6cc]">
              Direktori terbuka untuk menemukan titik isi ulang air minum yang
              bersih dan terverifikasi—mengurangi ketergantungan pada botol
              plastik sekali pakai dalam aktivitas harian.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-[#9db8a7] uppercase">
                Direktori
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li>
                  <Link href="/explore" className="text-[#dce7df] transition-colors hover:text-white">
                    Jelajahi Lokasi
                  </Link>
                </li>
                <li>
                  <Link href="/map" className="text-[#dce7df] transition-colors hover:text-white">
                    Peta Interaktif
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-[#9db8a7] uppercase">
                Akun
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li>
                  <Link href="/login" className="text-[#dce7df] transition-colors hover:text-white">
                    Masuk
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="text-[#dce7df] transition-colors hover:text-white">
                    Daftar Akun
                  </Link>
                </li>
                <li>
                  <Link href="/reports/create" className="text-[#dce7df] transition-colors hover:text-white">
                    Laporkan Lokasi
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-xs font-semibold tracking-wider text-[#9db8a7] uppercase">
                Data Peta
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#b9cdc0]">
                Tile peta disediakan oleh kontributor{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-[#6b8e78] underline-offset-2 hover:text-white"
                >
                  OpenStreetMap
                </a>
                . Data lokasi bersumber dari REST API RefillMap.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/15 pt-6 text-xs text-[#9db8a7] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} RefillMap — Proyek UAS Pemrograman Web.</p>
          <p>Air minum untuk bersama, sampah plastik berkurang.</p>
        </div>
      </div>
    </footer>
  );
}
