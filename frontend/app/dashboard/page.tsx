"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PlusCircle, ArrowRight, FileText, MapPin } from "lucide-react";
import { UserShell } from "@/components/layout/UserShell";
import { buttonClassName } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ReportStatusBadge } from "@/components/ui/Badge";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useAuth } from "@/contexts/AuthContext";
import { reportService } from "@/services/report.service";
import { getErrorMessage } from "@/services/api";
import { REPORT_TYPE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { Report } from "@/types";

export default function UserDashboardPage() {
  const { user, isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    in_progress: 0,
    resolved: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [recentRes, pendingRes, inProgressRes, resolvedRes] = await Promise.all([
        reportService.list({ page: 1, per_page: 5 }, signal),
        reportService.list({ status: "pending", page: 1, per_page: 1 }, signal),
        reportService.list({ status: "in_progress", page: 1, per_page: 1 }, signal),
        reportService.list({ status: "resolved", page: 1, per_page: 1 }, signal),
      ]);
      setReports(recentRes.data);
      setCounts({
        total: recentRes.meta.total,
        pending: pendingRes.meta.total,
        in_progress: inProgressRes.meta.total,
        resolved: resolvedRes.meta.total,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(getErrorMessage(err));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    const controller = new AbortController();
    void loadReports(controller.signal);
    return () => controller.abort();
  }, [authLoading, isAuthenticated, loadReports]);

  return (
    <UserShell
      title={`Halo, ${user?.name || "Pengguna"}`}
      description="Pantau riwayat laporan kondisi lokasi dan status tindak lanjut dari admin."
      actions={
        <Link
          href="/reports/create"
          className={buttonClassName({ variant: "primary", size: "sm" })}
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Buat Laporan
        </Link>
      }
    >
      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total Laporan", value: counts.total, tone: "text-ink" },
          { label: "Menunggu", value: counts.pending, tone: "text-amber" },
          { label: "Diproses", value: counts.in_progress, tone: "text-water" },
          { label: "Selesai", value: counts.resolved, tone: "text-brand" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-border bg-white p-4"
          >
            <p className="text-xs font-medium text-ink-muted">{item.label}</p>
            <p className={`mt-1.5 font-display text-3xl font-semibold ${item.tone}`}>
              {loading || error ? "—" : item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Reports */}
      <Card className="mt-6">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">
            {isAdmin ? "Laporan Terbaru Sistem" : "Laporan Terbaru Anda"}
          </h2>
          <Link
            href={isAdmin ? "/admin/reports" : "/my-reports"}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
          >
            Kelola Semua Laporan
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>

        <CardBody>
          {loading ? (
            <LoadingBlock label="Memuat riwayat laporan..." className="border-0 py-10" />
          ) : error ? (
            <ErrorState
              title="Laporan belum dapat dimuat"
              message={error}
              onRetry={() => void loadReports()}
            />
          ) : reports.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="Belum ada laporan yang dikirim"
              description="Jika Anda menemukan fasilitas isi ulang yang rusak, habis air, atau datanya tidak sesuai, kirim laporan untuk membantu pengguna lain."
              action={
                <Link
                  href="/reports/create"
                  className={buttonClassName({ variant: "primary", size: "sm" })}
                >
                  Buat Laporan Pertama
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {reports.slice(0, 5).map((report) => (
                <li
                  key={report.id}
                  className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <ReportStatusBadge status={report.status} />
                      <span className="text-xs font-medium text-ink-muted">
                        {REPORT_TYPE_LABELS[report.report_type] || report.report_type}
                      </span>
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                      <span className="truncate">
                        {report.refill_point?.name ||
                          `Lokasi #${report.refill_point_id}`}
                      </span>
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-ink-secondary">
                      {report.description}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-ink-muted">
                    {formatDate(report.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </UserShell>
  );
}
