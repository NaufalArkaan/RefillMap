"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FileText,
  LoaderCircle,
  MapPin,
  PlusCircle,
  XCircle,
} from "lucide-react";
import { UserShell } from "@/components/layout/UserShell";
import { Button, buttonClassName } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ReportStatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useAuth } from "@/contexts/AuthContext";
import { reportService } from "@/services/report.service";
import { getErrorMessage } from "@/services/api";
import { REPORT_TYPE_LABELS } from "@/lib/constants";
import { formatDate, formatDateTime, resolveMediaUrl } from "@/lib/utils";
import type { Report } from "@/types";

export default function UserDashboardPage() {
  const { user, isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    in_progress: 0,
    resolved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [detailImgError, setDetailImgError] = useState(false);

  const loadReports = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [recentRes, pendingRes, inProgressRes, resolvedRes, rejectedRes] =
        await Promise.all([
          reportService.list({ page: 1, per_page: 5 }, signal),
          reportService.list({ status: "pending", page: 1, per_page: 1 }, signal),
          reportService.list(
            { status: "in_progress", page: 1, per_page: 1 },
            signal
          ),
          reportService.list(
            { status: "resolved", page: 1, per_page: 1 },
            signal
          ),
          reportService.list(
            { status: "rejected", page: 1, per_page: 1 },
            signal
          ),
        ]);
      setReports(recentRes.data);
      setCounts({
        total: recentRes.meta.total,
        pending: pendingRes.meta.total,
        in_progress: inProgressRes.meta.total,
        resolved: resolvedRes.meta.total,
        rejected: rejectedRes.meta.total,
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

  const statItems = [
    {
      label: "Total Laporan",
      value: counts.total,
      icon: FileText,
      iconBg: "bg-surface-muted text-ink",
      valueColor: "text-ink",
    },
    {
      label: "Menunggu",
      value: counts.pending,
      icon: Clock,
      iconBg: "bg-amber-soft text-amber",
      valueColor: "text-amber",
    },
    {
      label: "Diproses",
      value: counts.in_progress,
      icon: LoaderCircle,
      iconBg: "bg-water-soft text-water",
      valueColor: "text-water",
    },
    {
      label: "Selesai",
      value: counts.resolved,
      icon: CheckCircle2,
      iconBg: "bg-brand-soft text-brand",
      valueColor: "text-brand",
    },
    {
      label: "Ditolak",
      value: counts.rejected,
      icon: XCircle,
      iconBg: "bg-danger-soft text-danger",
      valueColor: "text-danger",
    },
  ];

  return (
    <UserShell
      title={`Halo, ${user?.name || "Pengguna"}`}
      description="Pantau ringkasan laporan kondisi titik isi ulang dan status tindak lanjutnya."
      actions={
        <Link
          href="/reports/create"
          className={buttonClassName({
            variant: "primary",
            size: "md",
            className: "w-full rounded-full px-5 sm:w-auto",
          })}
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Buat Laporan
        </Link>
      }
    >
      {/* Report Statistics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-5">
        {statItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`rounded-2xl border border-border/90 bg-white p-3.5 sm:p-5 ${
                idx === 0 ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink-secondary">
                  {item.label}
                </p>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <p
                className={`mt-3 font-display text-3xl font-bold ${item.valueColor}`}
              >
                {loading || error ? "—" : item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Recent Reports */}
      <Card className="mt-7">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">
            {isAdmin ? "Laporan Terbaru Sistem" : "Riwayat Laporan Terbaru"}
          </h2>
          <Link
            href={isAdmin ? "/admin/reports" : "/my-reports"}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Lihat Semua Laporan
          </Link>
        </CardHeader>

        <CardBody>
          {loading ? (
            <LoadingBlock
              label="Memuat riwayat laporan..."
              className="border-0 py-8"
            />
          ) : error ? (
            <ErrorState
              title="Laporan belum dapat dimuat"
              message={error}
              onRetry={() => void loadReports()}
              className="border-0 py-8"
            />
          ) : reports.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="Belum ada laporan"
              description="Anda belum mengirimkan laporan kondisi lokasi. Gunakan tombol Buat Laporan di atas bila menemukan kendala."
              className="border-0 py-7"
            />
          ) : (
            <ul className="divide-y divide-border/80">
              {reports.slice(0, 5).map((report) => (
                <li key={report.id} className="first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailImgError(false);
                      setSelectedReport(report);
                    }}
                    className="flex w-full cursor-pointer flex-col justify-between gap-3 rounded-xl px-2 py-3.5 text-left transition-colors hover:bg-canvas/70 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <ReportStatusBadge status={report.status} />
                        <span className="text-xs font-medium text-ink-muted">
                          {REPORT_TYPE_LABELS[report.report_type] ||
                            report.report_type}
                        </span>
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-brand"
                          aria-hidden="true"
                        />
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
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {/* Quick Detail Modal */}
      <Modal
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title="Detail Laporan"
        description={
          selectedReport
            ? `Dikirim pada ${formatDateTime(selectedReport.created_at)}`
            : undefined
        }
        footer={
          <>
            <Link
              href={isAdmin ? "/admin/reports" : "/my-reports"}
              className={buttonClassName({ variant: "outline", size: "sm" })}
            >
              Kelola di Riwayat
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSelectedReport(null)}
            >
              Tutup
            </Button>
          </>
        }
      >
        {selectedReport && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <ReportStatusBadge status={selectedReport.status} />
              <span className="text-xs font-medium text-ink-secondary">
                {REPORT_TYPE_LABELS[selectedReport.report_type]}
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold text-ink-muted uppercase">
                Lokasi
              </p>
              <p className="mt-1 font-semibold text-ink">
                {selectedReport.refill_point?.name ||
                  `Lokasi #${selectedReport.refill_point_id}`}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-ink-muted uppercase">
                Deskripsi Laporan
              </p>
              <p className="mt-1 leading-relaxed text-ink-secondary">
                {selectedReport.description}
              </p>
            </div>

            {resolveMediaUrl(selectedReport.photo) && !detailImgError && (
              <div>
                <p className="text-xs font-semibold text-ink-muted uppercase">
                  Foto Pendukung
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveMediaUrl(selectedReport.photo)!}
                  alt="Foto pendukung laporan"
                  onError={() => setDetailImgError(true)}
                  className="mt-2 max-h-60 w-full rounded-xl border border-border object-cover"
                />
              </div>
            )}

            {selectedReport.admin_note && (
              <div className="rounded-xl border border-brand-soft-border bg-brand-soft p-3.5">
                <p className="text-xs font-semibold text-brand">
                  Catatan Admin
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink">
                  {selectedReport.admin_note}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </UserShell>
  );
}
