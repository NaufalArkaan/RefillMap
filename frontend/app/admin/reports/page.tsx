"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Flag, Eye, Search } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";
import { ReportStatusBadge } from "@/components/ui/Badge";
import { Field, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useDebounce } from "@/hooks/useDebounce";
import { reportService } from "@/services/report.service";
import { ApiError, getErrorMessage } from "@/services/api";
import {
  REPORT_STATUS_LABELS,
  REPORT_STATUS_ORDER,
  REPORT_TYPES,
  REPORT_TYPE_LABELS,
} from "@/lib/constants";
import {
  cn,
  extractFirstValidationError,
  formatDateTime,
  resolveMediaUrl,
} from "@/lib/utils";
import type { PaginationMeta, Report, ReportStatus, ReportType } from "@/types";

function parseStatusParam(raw: string | null): ReportStatus | "" {
  if (!raw) return "";
  return REPORT_STATUS_ORDER.includes(raw as ReportStatus)
    ? (raw as ReportStatus)
    : "";
}

function AdminReportsContent() {
  const searchParams = useSearchParams();
  const { isAdmin, isLoading: authLoading } = useAuth();
  const toast = useToast();

  const initialStatus = parseStatusParam(searchParams.get("status"));

  const [reports, setReports] = useState<Report[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [statusFilter, setStatusFilter] = useState<ReportStatus | "">(initialStatus);
  const [typeFilter, setTypeFilter] = useState<ReportType | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(searchInput, 350);
  const prevDebouncedSearchRef = useRef(debouncedSearch);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeReport, setActiveReport] = useState<Report | null>(null);
  const [activeImgError, setActiveImgError] = useState(false);
  const [nextStatus, setNextStatus] = useState<ReportStatus>("pending");
  const [adminNote, setAdminNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (prevDebouncedSearchRef.current !== debouncedSearch) {
      prevDebouncedSearchRef.current = debouncedSearch;
      setPage(1);
    }
  }, [debouncedSearch]);

  const loadReports = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await reportService.list(
          {
            status: statusFilter || undefined,
            report_type: typeFilter || undefined,
            search: debouncedSearch.trim() || undefined,
            page,
            per_page: 10,
          },
          signal
        );
        setReports(res.data);
        setMeta(res.meta);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(getErrorMessage(err));
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [statusFilter, typeFilter, debouncedSearch, page]
  );

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    const controller = new AbortController();
    void loadReports(controller.signal);
    return () => controller.abort();
  }, [authLoading, isAdmin, loadReports]);

  const openInspect = (report: Report) => {
    setActiveReport(report);
    setActiveImgError(false);
    setNextStatus(report.status);
    setAdminNote(report.admin_note || "");
    setFieldErrors({});
  };

  const handleUpdateStatus = async () => {
    if (!activeReport) return;
    setFieldErrors({});
    setUpdating(true);
    try {
      await reportService.updateStatus(activeReport.id, {
        status: nextStatus,
        admin_note: adminNote.trim() || null,
      });
      toast.success(
        "Status laporan diperbarui",
        `Diubah menjadi ${REPORT_STATUS_LABELS[nextStatus]}.`
      );
      setActiveReport(null);
      await loadReports();
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        setFieldErrors(err.errors);
      }
      toast.error("Gagal memperbarui status", getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <>
      <div className="mb-4 grid gap-2.5 rounded-2xl border border-border/90 bg-white p-3.5 sm:grid-cols-12 sm:gap-3 sm:p-4">
        <div className="relative sm:col-span-7">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari deskripsi, lokasi, atau pelapor..."
            aria-label="Cari deskripsi, lokasi, atau pelapor"
            className="rf-control h-10 pr-3 pl-9 text-sm"
          />
        </div>
        <div className="sm:col-span-5">
          <Select
            aria-label="Filter jenis laporan"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as ReportType | "");
              setPage(1);
            }}
          >
            <option value="">Semua Jenis Laporan</option>
            {REPORT_TYPES.map((t) => (
              <option key={t} value={t}>
                {REPORT_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="-mx-4 mb-5 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("");
            setPage(1);
          }}
          className={cn(
            "shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors",
            statusFilter === ""
              ? "border-brand bg-brand text-white"
              : "border-border bg-white text-ink-secondary hover:border-brand/40 hover:text-ink"
          )}
        >
          Semua
        </button>
        {REPORT_STATUS_ORDER.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => {
              setStatusFilter(status);
              setPage(1);
            }}
            className={cn(
              "shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors",
              statusFilter === status
                ? "border-brand bg-brand text-white"
                : "border-border bg-white text-ink-secondary hover:border-brand/40 hover:text-ink"
            )}
          >
            {REPORT_STATUS_LABELS[status]}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingBlock label="Memuat laporan masuk..." />
      ) : error ? (
        <ErrorState
          title="Gagal memuat laporan"
          message={error}
          onRetry={() => void loadReports()}
        />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={<Flag className="h-5 w-5" />}
          title="Tidak ada laporan"
          description="Belum ada laporan pengguna yang sesuai dengan filter ini."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/90 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                  <tr>
                    <th className="px-4 py-3">Lokasi & Pelapor</th>
                    <th className="px-4 py-3">Jenis</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reports.map((report) => (
                    <tr key={report.id} className="hover:bg-canvas/40">
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="truncate font-semibold text-ink">
                          {report.refill_point?.name ||
                            `Lokasi #${report.refill_point_id}`}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          Oleh {report.user?.name || `User #${report.user_id}`}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {REPORT_TYPE_LABELS[report.report_type] ||
                          report.report_type}
                      </td>
                      <td className="px-4 py-3.5">
                        <ReportStatusBadge status={report.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-muted whitespace-nowrap">
                        {formatDateTime(report.created_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openInspect(report)}
                          leftIcon={<Eye className="h-3.5 w-3.5" />}
                        >
                          Tinjau
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 md:hidden">
            {reports.map((report) => (
              <div
                key={report.id}
                className="rounded-2xl border border-border/90 bg-white p-3.5 sm:p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <ReportStatusBadge status={report.status} />
                  <span className="text-[11px] text-ink-muted">
                    {formatDateTime(report.created_at)}
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-semibold text-ink">
                  {report.refill_point?.name ||
                    `Lokasi #${report.refill_point_id}`}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {REPORT_TYPE_LABELS[report.report_type]} ·{" "}
                  {report.user?.name || `User #${report.user_id}`}
                </p>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                  {report.description}
                </p>
                <div className="mt-3.5 border-t border-border pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openInspect(report)}
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    className="h-9 w-full"
                  >
                    Tinjau & Ubah Status
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {meta && (
            <Pagination meta={meta} onPageChange={setPage} className="mt-6" />
          )}
        </>
      )}

      {/* Inspect & Update Status Modal */}
      <Modal
        isOpen={Boolean(activeReport)}
        onClose={() => setActiveReport(null)}
        title="Tinjau Laporan Pengguna"
        description={
          activeReport
            ? `Dikirim oleh ${activeReport.user?.name || `User #${activeReport.user_id}`} pada ${formatDateTime(activeReport.created_at)}`
            : undefined
        }
        size="lg"
        preventClose={updating}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveReport(null)}
              disabled={updating}
            >
              Tutup
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={updating}
              onClick={handleUpdateStatus}
            >
              Simpan Status
            </Button>
          </>
        }
      >
        {activeReport && (
          <div className="space-y-4">
            <div className="rounded-md border border-border bg-canvas p-3.5 text-sm">
              <p className="text-xs font-semibold text-ink-muted uppercase">
                Lokasi Dilaporkan
              </p>
              <p className="mt-0.5 font-semibold text-ink">
                {activeReport.refill_point?.name ||
                  `Lokasi #${activeReport.refill_point_id}`}
              </p>
              <p className="mt-2 text-xs font-semibold text-ink-muted uppercase">
                {REPORT_TYPE_LABELS[activeReport.report_type]}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                {activeReport.description}
              </p>
            </div>

            {resolveMediaUrl(activeReport.photo) && !activeImgError && (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-ink-muted uppercase">
                  Foto Pendukung
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveMediaUrl(activeReport.photo)!}
                  alt="Bukti laporan"
                  onError={() => setActiveImgError(true)}
                  className="max-h-60 w-full rounded-md border border-border object-cover"
                />
              </div>
            )}

            <Field
              label="Perbarui Status"
              htmlFor="admin-report-status"
              required
              error={extractFirstValidationError(fieldErrors, "status")}
            >
              <Select
                id="admin-report-status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as ReportStatus)}
                hasError={Boolean(fieldErrors.status)}
              >
                {REPORT_STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {REPORT_STATUS_LABELS[s]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Catatan Admin"
              htmlFor="admin-report-note"
              hint="Catatan ini dapat dilihat oleh pengguna pelapor."
              error={extractFirstValidationError(fieldErrors, "admin_note")}
            >
              <Textarea
                id="admin-report-note"
                rows={3}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                hasError={Boolean(fieldErrors.admin_note)}
                placeholder="Contoh: Tim sedang mengecek kondisi keran lokasi tersebut."
              />
            </Field>
          </div>
        )}
      </Modal>
    </>
  );
}

export default function AdminReportsPage() {
  return (
    <AdminShell
      title="Manajemen Laporan"
      description="Tinjau laporan kondisi dari pengguna dan perbarui status penyelesaiannya."
    >
      <Suspense fallback={<LoadingBlock label="Memuat halaman laporan..." />}>
        <AdminReportsContent />
      </Suspense>
    </AdminShell>
  );
}
