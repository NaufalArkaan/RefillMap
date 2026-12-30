"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  PlusCircle,
  Pencil,
  Trash2,
  Eye,
  FileText,
  MapPin,
  UploadCloud,
  X,
  Search,
} from "lucide-react";
import { UserShell } from "@/components/layout/UserShell";
import { Button, buttonClassName } from "@/components/ui/Button";
import { ReportStatusBadge } from "@/components/ui/Badge";
import { Field, Select, Textarea } from "@/components/ui/Input";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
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

export default function MyReportsPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const toast = useToast();
  const [reports, setReports] = useState<Report[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [statusFilter, setStatusFilter] = useState<ReportStatus | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(searchInput, 350);
  const prevDebouncedSearchRef = useRef(debouncedSearch);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailReport, setDetailReport] = useState<Report | null>(null);
  const [detailImgError, setDetailImgError] = useState(false);

  const [editReport, setEditReport] = useState<Report | null>(null);
  const [editType, setEditType] = useState<ReportType>("damaged_facility");
  const [editDescription, setEditDescription] = useState("");
  const [editPhoto, setEditPhoto] = useState<File | null>(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [editFieldErrors, setEditFieldErrors] = useState<Record<string, string[]>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Report | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    return () => {
      if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview);
    };
  }, [editPhotoPreview]);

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
    [statusFilter, debouncedSearch, page]
  );

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    const controller = new AbortController();
    void loadReports(controller.signal);
    return () => controller.abort();
  }, [authLoading, isAuthenticated, loadReports]);

  const canModifyReport = (report: Report) =>
    report.status === "pending" && report.user_id === user?.id;

  const openEditModal = (report: Report) => {
    if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview);
    setEditReport(report);
    setEditType(report.report_type);
    setEditDescription(report.description);
    setEditPhoto(null);
    setEditPhotoPreview(null);
    setRemoveExistingPhoto(false);
    setEditFieldErrors({});
  };

  const closeEditModal = () => {
    if (savingEdit) return;
    if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview);
    setEditPhotoPreview(null);
    setEditPhoto(null);
    setEditReport(null);
  };

  const handleEditPhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setEditFieldErrors((prev) => ({
        ...prev,
        photo: ["Ukuran foto maksimal 2 MB."],
      }));
      event.target.value = "";
      return;
    }
    setEditFieldErrors((prev) => {
      const next = { ...prev };
      delete next.photo;
      return next;
    });
    if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview);
    setEditPhoto(file);
    setEditPhotoPreview(URL.createObjectURL(file));
    setRemoveExistingPhoto(false);
  };

  const handleSaveEdit = async () => {
    if (!editReport) return;
    setEditFieldErrors({});
    if (editDescription.trim().length < 10) {
      setEditFieldErrors({
        description: ["Deskripsi minimal 10 karakter agar jelas."],
      });
      return;
    }

    setSavingEdit(true);
    try {
      await reportService.update(editReport.id, {
        report_type: editType,
        description: editDescription.trim(),
        photo: editPhoto,
        remove_photo: removeExistingPhoto && !editPhoto,
      });
      toast.success("Laporan diperbarui", "Perubahan berhasil disimpan.");
      if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview);
      setEditPhotoPreview(null);
      setEditPhoto(null);
      setEditReport(null);
      await loadReports();
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        setEditFieldErrors(err.errors);
      }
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
      if (reports.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      } else {
        await loadReports();
      }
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
      {/* Search & Status Filters */}
      <div className="mb-4 rounded-2xl border border-border/90 bg-white p-3.5 sm:p-4">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari lokasi atau isi laporan..."
            aria-label="Cari lokasi atau isi laporan"
            className="rf-control h-10 pr-3 pl-9 text-sm"
          />
        </div>
      </div>

      {/* Status Tabs */}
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
        <LoadingBlock label="Memuat daftar laporan..." />
      ) : error ? (
        <ErrorState
          title="Gagal memuat laporan"
          message={error}
          onRetry={() => void loadReports()}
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
            <Link
              href="/reports/create"
              className={buttonClassName({ variant: "primary", size: "sm" })}
            >
              Buat Laporan
            </Link>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border/90 bg-white md:block">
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
                            onClick={() => {
                              setDetailImgError(false);
                              setDetailReport(report);
                            }}
                            aria-label="Lihat detail laporan"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {canModifyReport(report) && (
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
                className="rounded-2xl border border-border/90 bg-white p-3.5 sm:p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <ReportStatusBadge status={report.status} />
                  <span className="text-[11px] text-ink-muted">
                    {formatDateTime(report.created_at)}
                  </span>
                </div>
                <p className="mt-2.5 flex items-start gap-1.5 text-sm font-semibold text-ink">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  <span className="min-w-0 break-words">
                    {report.refill_point?.name || `Lokasi #${report.refill_point_id}`}
                  </span>
                </p>
                <p className="mt-1 text-xs font-medium text-ink-muted">
                  {REPORT_TYPE_LABELS[report.report_type] || report.report_type}
                </p>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                  {report.description}
                </p>
                <div className="mt-3.5 flex flex-wrap gap-2 border-t border-border pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDetailImgError(false);
                      setDetailReport(report);
                    }}
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    className="h-9 flex-1"
                  >
                    Detail
                  </Button>
                  {canModifyReport(report) && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(report)}
                        leftIcon={<Pencil className="h-3.5 w-3.5" />}
                        className="h-9 flex-1"
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(report)}
                        className="h-9 text-danger hover:bg-danger-soft"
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

            {resolveMediaUrl(detailReport.photo) && !detailImgError && (
              <div>
                <p className="text-xs font-semibold text-ink-muted uppercase">
                  Foto Pendukung
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveMediaUrl(detailReport.photo)!}
                  alt="Foto pendukung laporan"
                  onError={() => setDetailImgError(true)}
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
        onClose={closeEditModal}
        title="Edit Laporan"
        description="Hanya laporan berstatus menunggu yang dapat diperbarui."
        preventClose={savingEdit}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={closeEditModal}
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
          <Field
            label="Jenis Permasalahan"
            htmlFor="edit-report-type"
            required
            error={extractFirstValidationError(editFieldErrors, "report_type")}
          >
            <Select
              id="edit-report-type"
              value={editType}
              onChange={(e) => setEditType(e.target.value as ReportType)}
              hasError={Boolean(editFieldErrors.report_type)}
            >
              {REPORT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {REPORT_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Deskripsi"
            htmlFor="edit-report-desc"
            required
            error={extractFirstValidationError(editFieldErrors, "description")}
          >
            <Textarea
              id="edit-report-desc"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              hasError={Boolean(editFieldErrors.description)}
              rows={4}
            />
          </Field>

          <Field
            label="Foto Pendukung (Opsional)"
            hint="Format JPG, PNG, atau WebP maksimal 2 MB."
            error={extractFirstValidationError(editFieldErrors, "photo")}
          >
            {editPhotoPreview ? (
              <div className="relative overflow-hidden rounded-md border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={editPhotoPreview}
                  alt="Pratinjau foto baru"
                  className="max-h-48 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(editPhotoPreview);
                    setEditPhotoPreview(null);
                    setEditPhoto(null);
                  }}
                  aria-label="Batalkan foto baru"
                  className="absolute top-2 right-2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/95 text-ink shadow-sm hover:text-danger"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : editReport &&
              resolveMediaUrl(editReport.photo) &&
              !removeExistingPhoto ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveMediaUrl(editReport.photo)!}
                  alt="Foto laporan saat ini"
                  className="max-h-44 w-full rounded-md border border-border object-cover"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className={buttonClassName({ variant: "outline", size: "sm" })}>
                    <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                    Ganti Foto
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleEditPhotoChange}
                      className="sr-only"
                    />
                  </label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setRemoveExistingPhoto(true)}
                    className="text-danger hover:bg-danger-soft"
                  >
                    Hapus Foto
                  </Button>
                </div>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-border-strong bg-canvas/60 px-4 py-5 text-center transition-colors hover:border-brand hover:bg-brand-soft/30">
                <UploadCloud className="h-5 w-5 text-brand" />
                <span className="text-xs font-medium text-ink">
                  Pilih foto pendukung baru
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleEditPhotoChange}
                  className="sr-only"
                />
              </label>
            )}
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
