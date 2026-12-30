"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { buttonClassName } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Beranda", exact: true },
  { href: "/explore", label: "Cari Lokasi", matchPaths: ["/explore", "/locations"] },
  { href: "/map", label: "Peta", matchPaths: ["/map"] },
];

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function Navbar({ variant = "default" }: { variant?: "default" | "hero" }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isAdmin, logout, isLoading } = useAuth();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const triggerId = useId();

  const isHeroDark = variant === "hero" && !scrolled && !mobileOpen;

  useEffect(() => {
    if (variant !== "hero") return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [variant]);

  useEffect(() => {
    setDropdownOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!dropdownOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    await logout();
    toast.info("Berhasil keluar", "Sesi akun Anda telah diakhiri.");
    router.push("/");
  };

  const focusMenuItems = () =>
    Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([disabled])'
      ) ?? []
    );

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setDropdownOpen(true);
      requestAnimationFrame(() => {
        focusMenuItems()[0]?.focus();
      });
    }
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = focusMenuItems();
    if (items.length === 0) return;

    const activeIndex = items.indexOf(document.activeElement as HTMLElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = activeIndex < 0 ? 0 : (activeIndex + 1) % items.length;
      items[next]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev =
        activeIndex <= 0 ? items.length - 1 : (activeIndex - 1) % items.length;
      items[prev]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      setDropdownOpen(false);
    }
  };

  const isLinkActive = (link: (typeof NAV_LINKS)[number]) => {
    if (link.exact) return pathname === link.href;
    return (link.matchPaths ?? [link.href]).some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  };

  const isSimplePathActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const isDashboardActive = isAdmin
    ? pathname.startsWith("/admin")
    : pathname === "/dashboard";

  const accountLinks = [
    { href: "/profile", label: "Profil Saya", icon: UserIcon },
    { href: "/my-reports", label: "Laporan Saya", icon: FileText },
    { href: "/reports/create", label: "Buat Laporan", icon: PlusCircle },
  ];

  return (
    <header
      className={cn(
        variant === "hero" ? "fixed inset-x-0 top-0" : "sticky top-0",
        "z-40 shadow-none transition-colors duration-250",
        isHeroDark
          ? "border-b border-white/10 bg-[#063B38]/85 backdrop-blur-md"
          : "border-b border-border bg-white/95 backdrop-blur-md"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Logo */}
        <Link
          href="/"
          className={cn(
            "flex shrink-0 items-center gap-2.5 transition-opacity hover:opacity-85",
            isHeroDark ? "text-white" : "text-ink"
          )}
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark tone={isHeroDark ? "light" : "dark"} className="h-7 w-7" />
          <span className="font-display text-lg font-bold tracking-tight">
            RefillMap
          </span>
        </Link>

        {/* Center: Primary Navigation */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  isHeroDark
                    ? active
                      ? "bg-white/14 font-semibold text-white"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                    : active
                      ? "bg-brand-soft font-semibold text-brand"
                      : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                )}
              >
                {active && (
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      isHeroDark ? "bg-[#13B8A6]" : "bg-brand"
                    )}
                    aria-hidden="true"
                  />
                )}
                {link.label}
              </Link>
            );
          })}

          {isAuthenticated && (
            <Link
              href={isAdmin ? "/admin" : "/dashboard"}
              aria-current={isDashboardActive ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                isHeroDark
                  ? isDashboardActive
                    ? "bg-white/14 font-semibold text-white"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                  : isDashboardActive
                    ? "bg-brand-soft font-semibold text-brand"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
              )}
            >
              {isDashboardActive && (
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    isHeroDark ? "bg-[#13B8A6]" : "bg-brand"
                  )}
                  aria-hidden="true"
                />
              )}
              {isAdmin ? "Panel Admin" : "Dasbor"}
            </Link>
          )}
        </nav>

        {/* Right: Auth Actions or Account Dropdown */}
        <div className="hidden items-center gap-2 md:flex">
          {isLoading ? (
            <div
              className={cn(
                "h-9 w-32 animate-pulse rounded-full",
                isHeroDark ? "bg-white/15" : "bg-surface-muted"
              )}
            />
          ) : isAuthenticated && user ? (
            <div ref={dropdownRef} className="relative">
              <button
                ref={triggerRef}
                id={triggerId}
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                onKeyDown={handleTriggerKeyDown}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                aria-controls={menuId}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2.5 rounded-full border py-1.5 pr-3 pl-1.5 text-sm font-medium transition-colors",
                  isHeroDark
                    ? dropdownOpen
                      ? "border-[#13B8A6] bg-white/16 text-white"
                      : "border-white/20 bg-white/10 text-white hover:bg-white/16"
                    : dropdownOpen
                      ? "border-brand/40 bg-brand-soft/60 text-ink"
                      : "border-border bg-white text-ink hover:border-border-strong hover:bg-surface-muted/60"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tracking-wide",
                    isHeroDark
                      ? "bg-[#13B8A6] text-[#063B38]"
                      : "bg-brand text-white"
                  )}
                >
                  {getInitials(user.name)}
                </span>
                <span className="max-w-36 truncate text-xs font-semibold">
                  {user.name}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-150",
                    isHeroDark ? "text-white/75" : "text-ink-muted",
                    dropdownOpen && "rotate-180"
                  )}
                />
              </button>

              {dropdownOpen && (
                <div
                  ref={menuRef}
                  id={menuId}
                  role="menu"
                  aria-labelledby={triggerId}
                  onKeyDown={handleMenuKeyDown}
                  className="rf-dropdown-panel absolute right-0 mt-2 w-64 origin-top-right rounded-2xl border border-border bg-white p-1.5 text-ink shadow-[0_18px_40px_-14px_rgba(16,44,41,0.2)]"
                >
                  <div className="flex items-center gap-3 rounded-xl bg-canvas px-3 py-2.5">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white"
                    >
                      {getInitials(user.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-ink-muted">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div className="mt-1.5 space-y-0.5">
                    {isAdmin && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        aria-current={
                          pathname.startsWith("/admin") ? "page" : undefined
                        }
                        onClick={() => setDropdownOpen(false)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                          pathname.startsWith("/admin")
                            ? "bg-brand-soft font-semibold text-brand"
                            : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                        )}
                      >
                        <ShieldCheck
                          className="h-4 w-4 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        <span>Panel Admin</span>
                      </Link>
                    )}

                    {accountLinks.map((item) => {
                      const Icon = item.icon;
                      const active = isSimplePathActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          aria-current={active ? "page" : undefined}
                          onClick={() => setDropdownOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                            active
                              ? "bg-brand-soft font-semibold text-brand"
                              : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              active ? "text-brand" : "text-ink-muted"
                            )}
                            aria-hidden="true"
                          />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>

                  <hr aria-hidden="true" className="my-1.5 border-border" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger-soft"
                  >
                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  "inline-flex h-8.5 items-center justify-center rounded-full px-4 text-xs font-semibold transition-colors",
                  isHeroDark
                    ? "text-white/90 hover:bg-white/10 hover:text-white"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                )}
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className={cn(
                  "inline-flex h-8.5 items-center justify-center rounded-full px-4 text-xs font-semibold transition-colors",
                  isHeroDark
                    ? "bg-[#13B8A6] text-[#042725] hover:bg-[#2DD4BF]"
                    : "bg-brand text-white hover:bg-brand-hover"
                )}
              >
                Daftar
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          className={cn(
            "inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition-colors md:hidden",
            isHeroDark
              ? "border-white/20 bg-white/10 text-white hover:bg-white/15"
              : "border-border bg-white text-ink hover:bg-surface-muted"
          )}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-white px-4 py-4 text-ink md:hidden">
          <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(link);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-soft font-semibold text-brand"
                      : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                  )}
                >
                  {active && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-brand"
                      aria-hidden="true"
                    />
                  )}
                  {link.label}
                </Link>
              );
            })}

            {isAuthenticated && user ? (
              <>
                <Link
                  href={isAdmin ? "/admin" : "/dashboard"}
                  aria-current={isDashboardActive ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    isDashboardActive
                      ? "bg-brand-soft font-semibold text-brand"
                      : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                  )}
                >
                  {isAdmin ? (
                    <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
                  ) : (
                    <LayoutDashboard
                      className="h-4 w-4 text-brand"
                      aria-hidden="true"
                    />
                  )}
                  {isAdmin ? "Panel Admin" : "Dasbor"}
                </Link>

                <hr aria-hidden="true" className="my-2 border-border" />

                <div className="flex items-center gap-3 rounded-xl bg-canvas px-3.5 py-2.5">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white"
                  >
                    {getInitials(user.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {user.email}
                    </p>
                  </div>
                </div>

                {accountLinks.map((item) => {
                  const Icon = item.icon;
                  const active = isSimplePathActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-brand-soft font-semibold text-brand"
                          : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4",
                          active ? "text-brand" : "text-ink-muted"
                        )}
                        aria-hidden="true"
                      />
                      {item.label}
                    </Link>
                  );
                })}

                <hr aria-hidden="true" className="my-1.5 border-border" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger-soft"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Keluar
                </button>
              </>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClassName({
                    variant: "outline",
                    className: "w-full rounded-full",
                  })}
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClassName({
                    variant: "primary",
                    className: "w-full rounded-full",
                  })}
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
