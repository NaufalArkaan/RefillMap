"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Clock, ArrowUpRight, CheckCircle2, Droplets } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { FACILITY_LABELS } from "@/lib/constants";
import { resolveMediaUrl, stripDemoTag } from "@/lib/utils";
import type { RefillPoint } from "@/types";

export function LocationCard({ location }: { location: RefillPoint }) {
  const [imageError, setImageError] = useState(false);
  const imageUrl = !imageError ? resolveMediaUrl(location.image) : null;
  const { clean: description, isDemo } = stripDemoTag(location.description);
  const facilities = Array.isArray(location.facilities) ? location.facilities : [];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-white transition-colors hover:border-border-strong">
      <Link
        href={`/locations/${location.id}`}
        className="relative block h-40 w-full overflow-hidden border-b border-border bg-surface-muted"
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={location.name}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="bg-topo-subtle flex h-full w-full flex-col justify-between bg-[#eaefe9] p-4">
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-white/90 px-2 py-0.5 text-[11px] font-medium text-brand border border-brand-soft-border">
                <Droplets className="h-3 w-3" aria-hidden="true" />
                {location.category?.name || "Refill Station"}
              </span>
              {location.is_verified && (
                <span
                  title="Lokasi terverifikasi"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
            </div>
            <p className="font-mono text-[11px] text-brand/70">
              {Number(location.latitude).toFixed(4)},{" "}
              {Number(location.longitude).toFixed(4)}
            </p>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-semibold tracking-wide text-brand-mid uppercase">
            {location.category?.name || "Kategori Umum"}
          </span>
          {isDemo && (
            <Badge variant="neutral" className="px-1.5 py-0 text-[10px]">
              Demo
            </Badge>
          )}
        </div>

        <h3 className="mt-1.5 font-display text-lg leading-snug font-semibold text-ink">
          <Link
            href={`/locations/${location.id}`}
            className="transition-colors group-hover:text-brand"
          >
            {location.name}
          </Link>
        </h3>

        <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-ink-secondary">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <span className="line-clamp-2">{location.address}</span>
        </p>

        {description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
            {description}
          </p>
        )}

        {facilities.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {facilities.slice(0, 2).map((facility) => (
              <span
                key={facility}
                className="rounded border border-border bg-canvas px-2 py-0.5 text-[11px] text-ink-secondary"
              >
                {FACILITY_LABELS[facility] || facility}
              </span>
            ))}
            {facilities.length > 2 && (
              <span className="rounded px-1.5 py-0.5 text-[11px] text-ink-muted">
                +{facilities.length - 2}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 truncate text-ink-muted">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {location.operating_hours || "Jam belum tercantum"}
            </span>
          </span>
          <Link
            href={`/locations/${location.id}`}
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand transition-colors hover:text-brand-hover"
          >
            Detail
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
