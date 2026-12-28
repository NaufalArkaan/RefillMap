import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { Popup } from "react-leaflet";
import type { RefillPoint } from "@/types";

// `!` is needed on the link because leaflet.css styles popup anchors outside Tailwind's layers.
export function RefillMapPopup({ location }: { location: RefillPoint }) {
  return (
    <Popup
      minWidth={220}
      maxWidth={260}
      // Leaves room for the "Lokasi Saya" button above the popup.
      autoPanPaddingTopLeft={[12, 56]}
      autoPanPaddingBottomRight={[12, 12]}
    >
      <div className="px-3.5 py-3">
        <div className="pr-5 text-[10px] font-semibold tracking-wider text-brand-mid uppercase">
          {location.category?.name || "Refill Station"}
        </div>
        <div className="mt-0.5 text-sm leading-snug font-semibold text-ink">
          {location.name}
        </div>
        <div className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
          {location.address}
        </div>
        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-ink-muted">
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          {location.operating_hours || "Jam belum tercantum"}
        </div>
        <Link
          href={`/locations/${location.id}`}
          className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-md bg-brand text-xs font-semibold text-white! hover:bg-brand-hover"
        >
          Lihat Detail
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Popup>
  );
}
