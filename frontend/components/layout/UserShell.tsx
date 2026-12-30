"use client";

import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { RouteGuard } from "./RouteGuard";

/**
 * Unified user-area shell using ONLY the single primary Navbar
 * (no duplicate sub-navbar).
 */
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
  return (
    <RouteGuard>
      <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
          <div className="mb-6 flex flex-col items-start justify-between gap-3.5 border-b border-border/80 pb-5 sm:mb-8 sm:flex-row sm:items-end sm:gap-4 sm:pb-6">
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {title}
              </h1>
              {description && (
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                  {description}
                </p>
              )}
            </div>
            {actions && (
              <div className="flex w-full shrink-0 flex-wrap items-center gap-2.5 sm:w-auto">
                {actions}
              </div>
            )}
          </div>

          {children}
        </main>

        <Footer />
      </div>
    </RouteGuard>
  );
}
