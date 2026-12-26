"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PlusCircle, ArrowRight, FileText, MapPin } from "lucide-react";
import { UserShell } from "@/components/layout/UserShell";
import { Button } from "@/components/ui/Button";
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
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportService.list({ page: 1, per_page: 50 });
      setReports(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const counts = {
    total: reports.length,
    pending: reports.filter((r) => r.status === "pending").length,
    in_progress: reports.filter((r) => r.status === "in_progress").length,
    resolved: reports.filter((r) => r.status === "resolved").length,
  };

  return (
    <UserShell
      title={`Halo, ${user?.name || "Pengguna"}`}
      description="Pantau riwayat laporan kondisi lokasi dan status tindak lanjut dari admin."
      actions={
        <Link href="/reports/create">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusCircle className="h-4 w-4" />}
          >
            Buat Laporan
          </Button>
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
              {loading ? "—" : item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Reports */}
      <Card className="mt-6">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Laporan Terbaru Anda</h2>
          <Link
            href="/my-reports"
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
              onRetry={loadReports}
            />
          ) : reports.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="Belum ada laporan yang dikirim"
              description="Jika Anda menemukan fasilitas isi ulang yang rusak, habis air, atau datanya tidak sesuai, kirim laporan untuk membantu pengguna lain."
              action={
                <Link href="/reports/create">
                  <Button variant="primary" size="sm">
                    Buat Laporan Pertama
                  </Button>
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
