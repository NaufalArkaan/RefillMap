import type { ReactNode } from "react";
import { AlertCircle, Droplets, Loader2, RefreshCw } from "lucide-react";
import { Button } from "./Button";
import { cn } from "@/lib/utils";

export function LoadingBlock({
  label = "Memuat data...",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-border/90 bg-white px-6 py-14 text-center",
        className
      )}
    >
      <Loader2 className="h-6 w-6 animate-spin text-brand" aria-hidden="true" />
      <p className="text-sm text-ink-secondary">{label}</p>
    </div>
  );
}

export function SkeletonCardGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-border/80 bg-white"
        >
          <div className="h-44 animate-pulse bg-surface-muted" />
          <div className="space-y-3 p-5">
            <div className="h-3.5 w-24 animate-pulse rounded-full bg-surface-muted" />
            <div className="h-5 w-4/5 animate-pulse rounded bg-surface-muted" />
            <div className="space-y-1.5">
              <div className="h-3 w-full animate-pulse rounded bg-surface-muted" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-surface-muted" />
            </div>
            <div className="flex gap-2 pt-2">
              <div className="h-6 w-20 animate-pulse rounded-full bg-surface-muted" />
              <div className="h-6 w-24 animate-pulse rounded-full bg-surface-muted" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-white px-6 py-14 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        {icon ?? <Droplets className="h-5 w-5" />}
      </div>
      <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Gagal memuat data",
  message,
  onRetry,
  className,
  action,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-danger-border bg-white px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-danger-soft text-danger">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-ink-secondary">
        {message}
      </p>
      {(onRetry || action) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Coba Lagi
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
