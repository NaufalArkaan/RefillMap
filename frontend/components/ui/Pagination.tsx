import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PaginationMeta } from "@/types";

export function Pagination({
  meta,
  onPageChange,
  className,
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  if (meta.last_page <= 1) return null;

  const { current_page, last_page, total, per_page } = meta;
  const from = (current_page - 1) * per_page + 1;
  const to = Math.min(current_page * per_page, total);

  const pages: Array<number | "ellipsis"> = [];
  for (let i = 1; i <= last_page; i += 1) {
    if (
      i === 1 ||
      i === last_page ||
      (i >= current_page - 1 && i <= current_page + 1)
    ) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "ellipsis") {
      pages.push("ellipsis");
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row",
        className
      )}
    >
      <p className="text-xs text-ink-muted">
        Menampilkan <span className="font-semibold text-ink">{from}–{to}</span>{" "}
        dari <span className="font-semibold text-ink">{total}</span> data
      </p>

      <nav aria-label="Navigasi halaman" className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(current_page - 1)}
          disabled={current_page <= 1}
          aria-label="Halaman sebelumnya"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-white text-ink-secondary transition-colors enabled:cursor-pointer hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pages.map((entry, idx) =>
          entry === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-xs text-ink-muted"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === current_page ? "page" : undefined}
              className={cn(
                "inline-flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-xl border px-2.5 text-xs font-semibold transition-colors",
                entry === current_page
                  ? "border-brand bg-brand text-white"
                  : "border-border bg-white text-ink-secondary hover:bg-surface-muted hover:text-ink"
              )}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(current_page + 1)}
          disabled={current_page >= last_page}
          aria-label="Halaman berikutnya"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-white text-ink-secondary transition-colors enabled:cursor-pointer hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </div>
  );
}
