"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  User as UserIcon,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { RouteGuard } from "./RouteGuard";
import { cn } from "@/lib/utils";

const USER_NAV = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/my-reports", label: "Laporan Saya", icon: FileText },
  { href: "/reports/create", label: "Buat Laporan", icon: PlusCircle },
  { href: "/profile", label: "Profil", icon: UserIcon },
];

export function UserShell({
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

  return (
    <RouteGuard>
      <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar />

        {/* Lighter, warmer sub-navigation distinct from Admin sidebar */}
        <div className="border-b border-border bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 overflow-x-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Navigasi akun"
              className="flex shrink-0 items-center gap-1"
            >
              {USER_NAV.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-2 border-b-2 px-3.5 py-3.5 text-sm font-medium whitespace-nowrap transition-colors",
                      active
                        ? "border-brand text-brand"
                        : "border-transparent text-ink-secondary hover:border-border-strong hover:text-ink"
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col items-start justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {title}
              </h1>
              {description && (
                <p className="mt-1 text-sm text-ink-secondary">{description}</p>
              )}
            </div>
            {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
          </div>

          {children}
        </main>

        <Footer />
      </div>
    </RouteGuard>
  );
}
