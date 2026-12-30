"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Clock, CheckCircle2 } from "lucide-react";
import { CategoryIllustration } from "./CategoryIllustration";
import { FACILITY_LABELS } from "@/lib/constants";
import { cn, resolveMediaUrl, stripDemoTag } from "@/lib/utils";
import type { RefillPoint } from "@/types";

export function LocationCard({
  location,
  compact = false,
}: {
  location: RefillPoint;
  compact?: boolean;
}) {
  const [imageError, setImageError] = useState(false);
  const imageUrl = !imageError ? resolveMediaUrl(location.image) : null;
  const { clean: description } = stripDemoTag(location.description);
  const facilities = Array.isArray(location.facilities) ? location.facilities : [];

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-[0_12px_26px_-14px_rgba(22,64,48,0.14)]"
      )}
    >
      <Link
        href={`/locations/${location.id}`}
        className={cn(
          "relative block w-full shrink-0 overflow-hidden border-b border-border/60 bg-surface-muted",
          compact ? "h-32" : "h-40"
        )}
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={location.name}
            loading="lazy"
            decoding="async"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <CategoryIllustration
            categorySlug={location.category?.slug}
            categoryName={location.category?.name}
            compact
            showLabel={false}
          />
        )}

        {location.is_verified && (
          <span
            title="Lokasi terverifikasi"
            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-0.5 text-[11px] font-semibold text-brand shadow-xs backdrop-blur-xs"
          >
            <CheckCircle2 className="h-3 w-3 text-brand" aria-hidden="true" />
            Terverifikasi
          </span>
        )}
      </Link>

      <div className={cn("flex flex-1 flex-col", compact ? "p-4" : "p-5")}>
        <p className="truncate text-[11px] font-semibold tracking-wide text-brand-sage uppercase">
          {location.category?.name || "Refill Station"}
        </p>

        <h3
          className={cn(
            "mt-1 line-clamp-2 leading-snug font-bold text-ink",
            compact ? "text-[15px]" : "text-base"
          )}
        >
          <Link
            href={`/locations/${location.id}`}
            className="transition-colors group-hover:text-brand"
          >
            {location.name}
          </Link>
        </h3>

        <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-ink-secondary">
          <MapPin
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted"
            aria-hidden="true"
          />
          <span className="line-clamp-2">{location.address}</span>
        </p>

        {!compact && description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
            {description}
          </p>
        )}

        {facilities.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {facilities.slice(0, 2).map((facility) => (
              <span
                key={facility}
                className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary"
              >
                {FACILITY_LABELS[facility] || facility}
              </span>
            ))}
            {facilities.length > 2 && (
              <span className="px-1 py-0.5 text-[11px] font-medium text-ink-muted">
                +{facilities.length - 2}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-ink-muted">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {location.operating_hours || "Jam belum tercantum"}
            </span>
          </span>
          <Link
            href={`/locations/${location.id}`}
            className="inline-flex shrink-0 items-center font-semibold text-brand transition-colors hover:text-brand-hover"
          >
            Detail
          </Link>
        </div>
      </div>
    </article>
  );
}
