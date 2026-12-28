"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  MapPin,
  Tags,
  Flag,
  Users,
  Menu,
  X,
  ArrowUpRight,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { RouteGuard } from "./RouteGuard";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/admin/locations", label: "Lokasi Refill", icon: MapPin },
  { href: "/admin/categories", label: "Kategori", icon: Tags },
  { href: "/admin/reports", label: "Laporan Masuk", icon: Flag },
  { href: "/admin/users", label: "Pengguna", icon: Users },
];

export function AdminShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [sidebarOpen]);

  const handleLogout = async () => {
    await logout();
    toast.info("Berhasil keluar", "Sesi administrator telah diakhiri.");
    router.push("/");
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#14261f] text-[#e6ede8]">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link
          href="/admin"
          className="flex items-center gap-2.5 text-white"
          onClick={() => setSidebarOpen(false)}
        >
          <BrandMark tone="light" className="h-6 w-6" />
          <div>
            <p className="font-display text-base leading-none font-semibold">
              RefillMap
            </p>
            <p className="mt-0.5 text-[10px] font-medium tracking-wider text-[#8fa998] uppercase">
              Konsol Admin
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup navigasi admin"
          className="rounded p-1 text-[#9cb4a4] hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Navigasi administrator" className="flex-1 space-y-1 p-3">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-mid text-white"
                  : "text-[#bfd0c5] hover:bg-white/8 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}

        <div className="my-4 border-t border-white/10" />

        <Link
          href="/explore"
          className="flex items-center justify-between rounded-md px-3 py-2 text-xs font-medium text-[#9fb6a7] transition-colors hover:bg-white/8 hover:text-white"
        >
          <span>Lihat Situs Publik</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-mid text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {user?.name || "Administrator"}
            </p>
            <p className="truncate text-[11px] text-[#9fb6a7]">
              {user?.email || "admin"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#d7e3db] transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <RouteGuard requireAdmin>
      <div className="flex min-h-screen bg-[#f2f0ea]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 lg:fixed lg:inset-y-0 lg:flex lg:flex-col">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi administrator"
          >
            <div
              className="fixed inset-0 bg-[#101813]/55"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-64 max-w-[82vw]">
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        {/* Main Panel */}
        <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-white px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Buka navigasi admin"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border text-ink hover:bg-surface-muted lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {title}
                </p>
                {description && (
                  <p className="hidden truncate text-xs text-ink-muted sm:block">
                    {description}
                  </p>
                )}
              </div>
            </div>
            {actions && (
              <div className="flex shrink-0 items-center gap-2">{actions}</div>
            )}
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </RouteGuard>
  );
}
