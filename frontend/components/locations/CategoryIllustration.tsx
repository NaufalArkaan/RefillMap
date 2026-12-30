import {
  Building2,
  Droplets,
  GraduationCap,
  Trees,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function getCategoryIcon(slug?: string | null) {
  const normalized = (slug || "").toLowerCase();
  if (normalized.includes("campus") || normalized.includes("kampus")) {
    return GraduationCap;
  }
  if (normalized.includes("commercial") || normalized.includes("komersial")) {
    return Building2;
  }
  if (normalized.includes("community") || normalized.includes("komunitas")) {
    return Users;
  }
  if (normalized.includes("public") || normalized.includes("taman")) {
    return Trees;
  }
  return Droplets;
}

/**
 * Clean, distinct Eco-Tech category illustration used when a refill point
 * has no uploaded photograph—never mimics a fake location photo or repeats card titles.
 */
export function CategoryIllustration({
  categorySlug,
  categoryName,
  className,
  compact = false,
  showLabel = true,
}: {
  categorySlug?: string | null;
  categoryName?: string | null;
  className?: string;
  compact?: boolean;
  showLabel?: boolean;
}) {
  const normalized = (categorySlug || "").toLowerCase();
  const Icon = getCategoryIcon(normalized);

  const palette = normalized.includes("campus")
    ? {
        bg: "from-[#ECF6F2] via-[#F5FAF8] to-[#E6F4FA]",
        ring: "border-water/20 text-water",
        accent: "#0E7490",
      }
    : normalized.includes("commercial")
      ? {
          bg: "from-[#EDF5F9] via-[#F7FAFC] to-[#EAF3EE]",
          ring: "border-brand-sage/30 text-brand",
          accent: "#1B4332",
        }
      : normalized.includes("community")
        ? {
            bg: "from-[#EEF6F0] via-[#F7FBF8] to-[#E9F5F2]",
            ring: "border-brand-mid/25 text-brand-mid",
            accent: "#2D6A4F",
          }
        : {
            bg: "from-[#EBF5EF] via-[#F6FAF7] to-[#E7F4FA]",
            ring: "border-brand/20 text-brand",
            accent: "#1B4332",
          };

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br",
        palette.bg,
        className
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 320 180"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
        preserveAspectRatio="xMidYMid slice"
      >
        <circle cx="268" cy="30" r="76" fill={palette.accent} fillOpacity="0.06" />
        <circle cx="52" cy="156" r="64" fill="#0284C7" fillOpacity="0.07" />
        <path
          d="M0 144C58 124 114 160 176 138C238 116 278 130 320 116V180H0V144Z"
          fill={palette.accent}
          fillOpacity="0.05"
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center text-center">
        <div
          className={cn(
            "flex items-center justify-center rounded-2xl border bg-white/90 shadow-xs backdrop-blur-xs",
            compact ? "h-11 w-11" : "h-14 w-14",
            palette.ring
          )}
        >
          <Icon className={compact ? "h-5 w-5" : "h-6 w-6"} aria-hidden="true" />
        </div>
        {showLabel && (
          <span className="mt-2.5 text-xs font-medium text-ink-secondary">
            {categoryName || "Titik Isi Ulang"}
          </span>
        )}
      </div>
    </div>
  );
}
