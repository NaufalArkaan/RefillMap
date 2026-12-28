"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (options: Omit<ToastItem, "id"> & { durationMs?: number }) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_STYLES: Record<
  ToastVariant,
  { wrapper: string; icon: typeof CheckCircle2; iconColor: string }
> = {
  success: {
    wrapper: "border-brand-soft-border bg-white",
    icon: CheckCircle2,
    iconColor: "text-brand",
  },
  error: {
    wrapper: "border-danger-border bg-white",
    icon: AlertCircle,
    iconColor: "text-danger",
  },
  warning: {
    wrapper: "border-amber-border bg-white",
    icon: AlertTriangle,
    iconColor: "text-amber",
  },
  info: {
    wrapper: "border-border-strong bg-white",
    icon: Info,
    iconColor: "text-water",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const showToast = useCallback(
    ({
      title,
      description,
      variant,
      durationMs = 4500,
    }: Omit<ToastItem, "id"> & { durationMs?: number }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => {
        const overflowCount = Math.max(0, prev.length - 3);
        if (overflowCount > 0) {
          prev.slice(0, overflowCount).forEach((evicted) => {
            const evictedTimer = timersRef.current.get(evicted.id);
            if (evictedTimer) {
              window.clearTimeout(evictedTimer);
              timersRef.current.delete(evicted.id);
            }
          });
        }
        return [...prev.slice(-3), { id, title, description, variant }];
      });

      const timer = window.setTimeout(() => dismiss(id), durationMs);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  const success = useCallback(
    (title: string, description?: string) =>
      showToast({ title, description, variant: "success" }),
    [showToast]
  );
  const error = useCallback(
    (title: string, description?: string) =>
      showToast({ title, description, variant: "error", durationMs: 6000 }),
    [showToast]
  );
  const info = useCallback(
    (title: string, description?: string) =>
      showToast({ title, description, variant: "info" }),
    [showToast]
  );
  const warning = useCallback(
    (title: string, description?: string) =>
      showToast({ title, description, variant: "warning", durationMs: 5500 }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, success, error, info, warning }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      >
        {toasts.map((toast) => {
          const config = VARIANT_STYLES[toast.variant];
          const Icon = config.icon;
          return (
            <div
              key={toast.id}
              role="status"
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-lg border p-3.5 shadow-[0_10px_30px_-10px_rgba(28,31,29,0.2)] transition-all",
                config.wrapper
              )}
            >
              <Icon className={cn("mt-0.5 h-4.5 w-4.5 shrink-0", config.iconColor)} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Tutup notifikasi"
                className="rounded p-1 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast harus digunakan di dalam ToastProvider");
  }
  return ctx;
}
