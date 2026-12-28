"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LogOut, LayoutDashboard, ShieldCheck, User as UserIcon } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button, buttonClassName } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { cn } from "@/lib/utils";

const PUBLIC_LINKS = [
  { href: "/explore", label: "Jelajahi" },
  { href: "/map", label: "Peta" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isAdmin, logout, isLoading } = useAuth();
  const toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    toast.info("Berhasil keluar", "Sampai jumpa kembali di RefillMap.");
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-ink transition-opacity hover:opacity-85"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark className="h-7 w-7" />
          <span className="font-display text-xl font-semibold tracking-tight">
            RefillMap
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 md:flex"
        >
          {PUBLIC_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-soft text-brand"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            );
          })}
          {isAuthenticated && (
            <Link
              href={isAdmin ? "/admin" : "/dashboard"}
              className={cn(
                "rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/dashboard") ||
                  pathname.startsWith("/my-reports") ||
                  pathname.startsWith("/reports") ||
                  pathname.startsWith("/profile") ||
                  pathname.startsWith("/admin")
                  ? "bg-brand-soft text-brand"
                  : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
              )}
            >
              {isAdmin ? "Panel Admin" : "Dasbor"}
            </Link>
          )}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {isLoading ? (
            <div className="h-9 w-28 animate-pulse rounded-md bg-surface-muted" />
          ) : isAuthenticated && user ? (
            <>
              <Link
                href={isAdmin ? "/admin" : "/profile"}
                className="flex items-center gap-2 rounded-md border border-border bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-border-strong"
              >
                {isAdmin ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-ink-muted" />
                )}
                <span className="max-w-35 truncate">{user.name}</span>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
              >
                Keluar
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClassName({ variant: "ghost", size: "sm" })}>
                Masuk
              </Link>
              <Link href="/register" className={buttonClassName({ variant: "primary", size: "sm" })}>
                Daftar
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-white text-ink transition-colors hover:bg-surface-muted md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 py-4 md:hidden">
          <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
            {PUBLIC_LINKS.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-md px-3 py-2.5 text-sm font-medium",
                    active
                      ? "bg-brand-soft text-brand"
                      : "text-ink-secondary hover:bg-surface-muted"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            {isAuthenticated && user ? (
              <>
                <Link
                  href={isAdmin ? "/admin" : "/dashboard"}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-ink-secondary hover:bg-surface-muted"
                >
                  {isAdmin ? (
                    <ShieldCheck className="h-4 w-4 text-brand" />
                  ) : (
                    <LayoutDashboard className="h-4 w-4 text-brand" />
                  )}
                  {isAdmin ? "Panel Admin" : "Dasbor Saya"}
                </Link>
                {!isAdmin && (
                  <>
                    <Link
                      href="/my-reports"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-md px-3 py-2.5 text-sm font-medium text-ink-secondary hover:bg-surface-muted"
                    >
                      Laporan Saya
                    </Link>
                    <Link
                      href="/reports/create"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-md px-3 py-2.5 text-sm font-medium text-ink-secondary hover:bg-surface-muted"
                    >
                      Buat Laporan
                    </Link>
                  </>
                )}
                <div className="my-2 border-t border-border" />
                <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                  <Link
                    href={isAdmin ? "/admin" : "/profile"}
                    onClick={() => setMobileOpen(false)}
                    className="min-w-0 flex-1 rounded-md py-1 transition-colors hover:text-brand"
                  >
                    <p className="truncate text-sm font-semibold text-ink">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-ink-muted">{user.email}</p>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    leftIcon={<LogOut className="h-3.5 w-3.5" />}
                  >
                    Keluar
                  </Button>
                </div>
              </>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClassName({ variant: "outline", className: "w-full" })}
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClassName({ variant: "primary", className: "w-full" })}
                >
                  Daftar
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
