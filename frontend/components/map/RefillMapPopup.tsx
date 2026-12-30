import Link from "next/link";
import { Clock } from "lucide-react";
import { Popup } from "react-leaflet";
import type { RefillPoint } from "@/types";

// `!` is needed on the link because leaflet.css styles popup anchors outside Tailwind's layers.
export function RefillMapPopup({ location }: { location: RefillPoint }) {
  return (
    <Popup
      minWidth={230}
      maxWidth={270}
      autoPanPaddingTopLeft={[12, 56]}
      autoPanPaddingBottomRight={[12, 12]}
    >
      <div className="px-4 py-3.5">
        <div className="pr-5 text-[11px] font-semibold text-water">
          {location.category?.name || "Refill Station"}
        </div>
        <div className="mt-0.5 text-sm leading-snug font-bold text-ink">
          {location.name}
        </div>
        <div className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
          {location.address}
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-muted">
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          {location.operating_hours || "Jam belum tercantum"}
        </div>
        <Link
          href={`/locations/${location.id}`}
          className="mt-3 flex h-9 items-center justify-center rounded-xl bg-brand text-xs font-semibold text-white! transition-colors hover:bg-brand-hover"
        >
          Lihat Detail
        </Link>
      </div>
    </Popup>
  );
}
