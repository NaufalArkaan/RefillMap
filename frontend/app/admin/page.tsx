"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Tags,
  Users,
  Flag,
  Clock,
  Plus,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { buttonClassName } from "@/components/ui/Button";
import { ReportStatusBadge } from "@/components/ui/Badge";
import { ErrorState, LoadingBlock } from "@/components/ui/States";
import { useAuth } from "@/contexts/AuthContext";
import { dashboardService } from "@/services/dashboard.service";
import { categoryService } from "@/services/category.service";
import { reportService } from "@/services/report.service";
import { getErrorMessage } from "@/services/api";
import { REPORT_TYPE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { Category, DashboardStats, Report } from "@/types";

export default function AdminDashboardPage() {
  const { isAdmin, isLoading: authLoading } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pendingReports, setPendingReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [reportsError, setReportsError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    setCategoriesError(null);
    setReportsError(null);
    try {
      const [statsRes, catRes, reportRes] = await Promise.allSettled([
        dashboardService.getStats(signal),
        categoryService.list({ per_page: 20 }, signal),
        reportService.list({ status: "pending", page: 1, per_page: 5 }, signal),
      ]);

      if (signal?.aborted) return;

      if (statsRes.status === "fulfilled") {
        setStats(statsRes.value.data);
      } else {
        setError(getErrorMessage(statsRes.reason));
      }

      if (catRes.status === "fulfilled") {
        setCategories(catRes.value.data);
      } else {
        setCategoriesError(getErrorMessage(catRes.reason));
      }

      if (reportRes.status === "fulfilled") {
        setPendingReports(reportRes.value.data);
      } else {
        setReportsError(getErrorMessage(reportRes.reason));
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    const controller = new AbortController();
    void loadDashboard(controller.signal);
    return () => controller.abort();
  }, [authLoading, isAdmin, loadDashboard]);

  const maxCatCount = Math.max(
    1,
    ...categories.map((c) => c.refill_points_count ?? 0)
  );

  return (
    <AdminShell
      title="Ringkasan Sistem"
      description="Statistik aktual direktori, kategori, pengguna, dan laporan masuk."
      actions={
        <Link
          href="/admin/locations"
          className={buttonClassName({
            variant: "primary",
            size: "sm",
            className: "h-9 w-full sm:h-8 sm:w-auto",
          })}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Kelola Lokasi
        </Link>
      }
    >
      {loading ? (
        <LoadingBlock label="Mengambil statistik dashboard..." />
      ) : (
        <div className="space-y-6">
          {error && (
            <ErrorState
              title="Statistik dashboard belum tersedia"
              message={error}
              onRetry={() => void loadDashboard()}
            />
          )}

          {/* Primary KPI Strip */}
          {stats && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {[
                {
                  label: "Total Lokasi",
                  value: stats.total_refill_points,
                  icon: MapPin,
                  href: "/admin/locations",
                  tone: "text-brand",
                },
                {
                  label: "Kategori",
                  value: stats.total_categories,
                  icon: Tags,
                  href: "/admin/categories",
                  tone: "text-ink",
                },
                {
                  label: "Pengguna",
                  value: stats.total_users,
                  icon: Users,
                  href: "/admin/users",
                  tone: "text-ink",
                },
                {
                  label: "Total Laporan",
                  value: stats.total_reports,
                  icon: Flag,
                  href: "/admin/reports",
                  tone: "text-ink",
                },
                {
                  label: "Perlu Tinjauan",
                  value: stats.pending_reports,
                  icon: Clock,
                  href: "/admin/reports?status=pending",
                  tone: "text-amber",
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`rounded-2xl border border-border/90 bg-white p-3.5 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-xs sm:p-4 ${
                      idx === 0 ? "col-span-2 sm:col-span-1" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between text-ink-muted">
                      <span className="text-xs font-medium">{item.label}</span>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <p
                      className={`mt-2.5 font-display text-3xl font-bold ${item.tone}`}
                    >
                      {item.value}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Purposeful Split: Category Distribution + Pending Reports */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">
                  Sebaran Lokasi per Kategori
                </h2>
                <Link
                  href="/admin/categories"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Kelola
                </Link>
              </CardHeader>
              <CardBody>
                {categoriesError ? (
                  <p className="py-6 text-center text-xs text-danger">
                    Gagal memuat kategori: {categoriesError}
                  </p>
                ) : categories.length === 0 ? (
                  <p className="py-6 text-center text-xs text-ink-muted">
                    Belum ada data kategori.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {categories.map((cat) => {
                      const count = cat.refill_points_count ?? 0;
                      const widthPct = Math.round((count / maxCatCount) * 100);
                      return (
                        <div key={cat.id}>
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="truncate font-medium text-ink">
                              {cat.name}
                            </span>
                            <span className="font-mono text-ink-muted">
                              {count}
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-brand transition-all duration-300"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardBody>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">
                  Laporan Menunggu Tindak Lanjut
                </h2>
                <Link
                  href="/admin/reports"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Semua Laporan
                </Link>
              </CardHeader>
              <CardBody>
                {reportsError ? (
                  <p className="py-8 text-center text-xs text-danger">
                    Gagal memuat laporan: {reportsError}
                  </p>
                ) : pendingReports.length === 0 ? (
                  <p className="py-8 text-center text-xs text-ink-muted">
                    Tidak ada laporan menunggu peninjauan saat ini.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {pendingReports.map((report) => (
                      <li key={report.id} className="first:pt-0 last:pb-0">
                        <Link
                          href="/admin/reports?status=pending"
                          className="flex flex-col justify-between gap-2 rounded-xl px-2 py-3.5 transition-colors hover:bg-canvas/70 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <ReportStatusBadge status={report.status} />
                              <span className="text-xs text-ink-muted">
                                {REPORT_TYPE_LABELS[report.report_type] ||
                                  report.report_type}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-sm font-semibold text-ink">
                              {report.refill_point?.name ||
                                `Lokasi #${report.refill_point_id}`}
                            </p>
                            <p className="line-clamp-1 text-xs text-ink-secondary">
                              {report.description}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs text-ink-muted">
                            {formatDate(report.created_at)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
