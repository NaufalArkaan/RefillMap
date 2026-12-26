"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  PlusCircle,
  Pencil,
  Trash2,
  Eye,
  FileText,
  MapPin,
} from "lucide-react";
import { UserShell } from "@/components/layout/UserShell";
import { Button } from "@/components/ui/Button";
import { ReportStatusBadge } from "@/components/ui/Badge";
import { Field, Select, Textarea } from "@/components/ui/Input";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useToast } from "@/contexts/ToastContext";
import { reportService } from "@/services/report.service";
import { ApiError, getErrorMessage } from "@/services/api";
import {
  REPORT_STATUS_LABELS,
  REPORT_STATUS_ORDER,
  REPORT_TYPES,
  REPORT_TYPE_LABELS,
} from "@/lib/constants";
import { cn, formatDateTime, resolveMediaUrl } from "@/lib/utils";
import type { PaginationMeta, Report, ReportStatus, ReportType } from "@/types";

export default function MyReportsPage() {
  const toast = useToast();
  const [reports, setReports] = useState<Report[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [statusFilter, setStatusFilter] = useState<ReportStatus | "">("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailReport, setDetailReport] = useState<Report | null>(null);
  const [editReport, setEditReport] = useState<Report | null>(null);
  const [editType, setEditType] = useState<ReportType>("damaged_facility");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Report | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportService.list({
        status: statusFilter || undefined,
        page,
        per_page: 10,
      });
      setReports(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const openEditModal = (report: Report) => {
    setEditReport(report);
    setEditType(report.report_type);
    setEditDescription(report.description);
  };

  const handleSaveEdit = async () => {
    if (!editReport) return;
    if (!editDescription.trim()) {
      toast.error("Deskripsi wajib diisi");
      return;
    }

    setSavingEdit(true);
    try {
      await reportService.update(editReport.id, {
        report_type: editType,
        description: editDescription.trim(),
      });
      toast.success("Laporan diperbarui", "Perubahan berhasil disimpan.");
      setEditReport(null);
      await loadReports();
    } catch (err) {
      toast.error(
        "Gagal memperbarui laporan",
        err instanceof ApiError ? err.message : getErrorMessage(err)
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await reportService.remove(deleteTarget.id);
      toast.success("Laporan dihapus");
      setDeleteTarget(null);
      await loadReports();
    } catch (err) {
      toast.error("Gagal menghapus laporan", getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <UserShell
      title="Riwayat Laporan Saya"
      description="Laporan berstatus menunggu masih dapat diubah atau dihapus sebelum ditinjau admin."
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
      {/* Status Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("");
            setPage(1);
          }}
          className={cn(
            "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
            statusFilter === ""
              ? "border-brand bg-brand text-white"
              : "border-border bg-white text-ink-secondary hover:bg-surface-muted"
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
              "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
              statusFilter === status
                ? "border-brand bg-brand text-white"
                : "border-border bg-white text-ink-secondary hover:bg-surface-muted"
            )}
          >
            {REPORT_STATUS_LABELS[status]}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingBlock label="Memuat daftar laporan..." />
      ) : error ? (
        <ErrorState
          title="Gagal memuat laporan"
          message={error}
          onRetry={loadReports}
        />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="Belum ada laporan"
          description={
            statusFilter
              ? `Tidak ada laporan dengan status "${REPORT_STATUS_LABELS[statusFilter]}".`
              : "Anda belum pernah mengirimkan laporan kondisi lokasi."
          }
          action={
            <Link href="/reports/create">
              <Button variant="primary" size="sm">
                Buat Laporan
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-lg border border-border bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                  <tr>
                    <th className="px-4 py-3">Lokasi</th>
                    <th className="px-4 py-3">Jenis</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reports.map((report) => (
                    <tr key={report.id} className="hover:bg-canvas/50">
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="truncate font-semibold text-ink">
                          {report.refill_point?.name ||
                            `Lokasi #${report.refill_point_id}`}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                          {report.description}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {REPORT_TYPE_LABELS[report.report_type] || report.report_type}
                      </td>
                      <td className="px-4 py-3.5">
                        <ReportStatusBadge status={report.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-muted whitespace-nowrap">
                        {formatDateTime(report.created_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDetailReport(report)}
                            aria-label="Lihat detail laporan"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {report.status === "pending" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditModal(report)}
                                aria-label="Edit laporan"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteTarget(report)}
                                aria-label="Hapus laporan"
                                className="text-danger hover:bg-danger-soft hover:text-danger"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {reports.map((report) => (
              <div
                key={report.id}
                className="rounded-lg border border-border bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <ReportStatusBadge status={report.status} />
                  <span className="text-[11px] text-ink-muted">
                    {formatDateTime(report.created_at)}
                  </span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                  {report.refill_point?.name || `Lokasi #${report.refill_point_id}`}
                </p>
                <p className="mt-1 text-xs font-medium text-ink-muted">
                  {REPORT_TYPE_LABELS[report.report_type] || report.report_type}
                </p>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                  {report.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDetailReport(report)}
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                  >
                    Detail
                  </Button>
                  {report.status === "pending" && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(report)}
                        leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(report)}
                        className="text-danger hover:bg-danger-soft"
                        leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      >
                        Hapus
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {meta && (
            <Pagination meta={meta} onPageChange={setPage} className="mt-6" />
          )}
        </>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailReport)}
        onClose={() => setDetailReport(null)}
        title="Detail Laporan"
        description={
          detailReport
            ? `Dikirim pada ${formatDateTime(detailReport.created_at)}`
            : undefined
        }
        footer={
          <Button variant="outline" size="sm" onClick={() => setDetailReport(null)}>
            Tutup
          </Button>
        }
      >
        {detailReport && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <ReportStatusBadge status={detailReport.status} />
              <span className="text-xs font-medium text-ink-secondary">
                {REPORT_TYPE_LABELS[detailReport.report_type]}
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold text-ink-muted uppercase">Lokasi</p>
              <p className="mt-1 font-semibold text-ink">
                {detailReport.refill_point?.name ||
                  `Lokasi #${detailReport.refill_point_id}`}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-ink-muted uppercase">
                Deskripsi Laporan
              </p>
              <p className="mt-1 leading-relaxed text-ink-secondary">
                {detailReport.description}
              </p>
            </div>

            {resolveMediaUrl(detailReport.photo) && (
              <div>
                <p className="text-xs font-semibold text-ink-muted uppercase">
                  Foto Pendukung
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveMediaUrl(detailReport.photo)!}
                  alt="Foto pendukung laporan"
                  className="mt-2 max-h-64 w-full rounded-md border border-border object-cover"
                />
              </div>
            )}

            {detailReport.admin_note && (
              <div className="rounded-md border border-brand-soft-border bg-brand-soft p-3">
                <p className="text-xs font-semibold text-brand">Catatan Admin</p>
                <p className="mt-1 text-xs leading-relaxed text-ink">
                  {detailReport.admin_note}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editReport)}
        onClose={() => setEditReport(null)}
        title="Edit Laporan"
        description="Hanya laporan berstatus menunggu yang dapat diperbarui."
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditReport(null)}
              disabled={savingEdit}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={savingEdit}
              onClick={handleSaveEdit}
            >
              Simpan Perubahan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Jenis Permasalahan" htmlFor="edit-report-type" required>
            <Select
              id="edit-report-type"
              value={editType}
              onChange={(e) => setEditType(e.target.value as ReportType)}
            >
              {REPORT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {REPORT_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Deskripsi" htmlFor="edit-report-desc" required>
            <Textarea
              id="edit-report-desc"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              rows={4}
            />
          </Field>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Laporan?"
        message="Laporan yang dihapus tidak dapat dipulihkan. Lanjutkan menghapus laporan ini?"
        confirmLabel="Ya, Hapus"
        isLoading={deleting}
      />
    </UserShell>
  );
}
