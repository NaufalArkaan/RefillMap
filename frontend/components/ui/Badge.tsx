import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { REPORT_STATUS_LABELS } from "@/lib/constants";
import type { ReportStatus } from "@/types";

export type BadgeVariant =
  | "neutral"
  | "brand"
  | "water"
  | "amber"
  | "danger";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-surface-muted text-ink-secondary border-border",
  brand: "bg-brand-soft text-brand border-brand-soft-border",
  water: "bg-water-soft text-water border-[#bce0ee]",
  amber: "bg-amber-soft text-amber border-amber-border",
  danger: "bg-danger-soft text-danger border-danger-border",
};

export function Badge({
  variant = "neutral",
  dot = false,
  className,
  children,
}: {
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 rounded-full bg-current"
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

const REPORT_STATUS_VARIANTS: Record<ReportStatus, BadgeVariant> = {
  pending: "amber",
  in_progress: "water",
  resolved: "brand",
  rejected: "danger",
};

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return (
    <Badge variant={REPORT_STATUS_VARIANTS[status] ?? "neutral"} dot>
      {REPORT_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
