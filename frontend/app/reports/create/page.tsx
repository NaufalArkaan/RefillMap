"use client";

import { Suspense, useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { UploadCloud, X, AlertCircle, Send } from "lucide-react";
import { UserShell } from "@/components/layout/UserShell";
import { Button, buttonClassName } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Field, Select, Textarea } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { locationService } from "@/services/location.service";
import { reportService } from "@/services/report.service";
import { ApiError, getErrorMessage } from "@/services/api";
import {
  REPORT_TYPES,
  REPORT_TYPE_DESCRIPTIONS,
  REPORT_TYPE_LABELS,
} from "@/lib/constants";
import { cn, extractFirstValidationError } from "@/lib/utils";
import type { RefillPoint, ReportType } from "@/types";

function CreateReportForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const toast = useToast();

  const preselectedId = searchParams.get("refill_point_id") || "";

  const [locations, setLocations] = useState<RefillPoint[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [locationsError, setLocationsError] = useState<string | null>(null);

  const [refillPointId, setRefillPointId] = useState(preselectedId);
  const [reportType, setReportType] = useState<ReportType>("damaged_facility");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const loadLocations = useCallback(async (signal?: AbortSignal) => {
    setLoadingLocations(true);
    setLocationsError(null);
    try {
      const res = await locationService.listAll(
        { is_active: true, is_verified: true },
        signal
      );
      setLocations(res.data);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setLocationsError(getErrorMessage(err));
    } finally {
      if (!signal?.aborted) {
        setLoadingLocations(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    const controller = new AbortController();
    void loadLocations(controller.signal);
    return () => controller.abort();
  }, [authLoading, isAuthenticated, loadLocations]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setFieldErrors((prev) => ({
        ...prev,
        photo: ["Ukuran foto maksimal 2 MB."],
      }));
      event.target.value = "";
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.photo;
      return next;
    });

    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(null);
    setPhotoPreview(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const clientErrors: Record<string, string[]> = {};
    if (!refillPointId) {
      clientErrors.refill_point_id = ["Pilih lokasi yang ingin dilaporkan."];
    }
    if (description.trim().length < 10) {
      clientErrors.description = ["Deskripsi minimal 10 karakter agar jelas."];
    }
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await reportService.create({
        refill_point_id: Number(refillPointId),
        report_type: reportType,
        description: description.trim(),
        photo,
      });
      toast.success(
        "Laporan terkirim",
        "Terima kasih. Laporan Anda berstatus menunggu peninjauan admin."
      );
      router.push("/my-reports");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setFieldErrors(err.errors);
        setFormError(err.message);
      } else {
        setFormError("Gagal mengirim laporan. Silakan coba kembali.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <Card>
        <CardBody>
          {formError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-md border border-danger-border bg-danger-soft px-3.5 py-3 text-xs leading-relaxed text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <Field
              label="Lokasi Refill Station"
              htmlFor="report-location"
              required
              error={extractFirstValidationError(fieldErrors, "refill_point_id")}
            >
              <Select
                id="report-location"
                value={refillPointId}
                onChange={(e) => setRefillPointId(e.target.value)}
                disabled={loadingLocations}
                hasError={Boolean(fieldErrors.refill_point_id)}
              >
                <option value="">
                  {loadingLocations
                    ? "Memuat daftar lokasi..."
                    : "Pilih lokasi yang dilaporkan"}
                </option>
                {locations.map((loc) => (
                  <option key={loc.id} value={String(loc.id)}>
                    {loc.name}
                  </option>
                ))}
              </Select>
              {locationsError && (
                <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger">
                  <span>Gagal memuat daftar lokasi: {locationsError}</span>
                  <button
                    type="button"
                    onClick={() => void loadLocations()}
                    className="shrink-0 font-semibold underline"
                  >
                    Coba lagi
                  </button>
                </div>
              )}
            </Field>

            <Field
              label="Jenis Permasalahan"
              required
              error={extractFirstValidationError(fieldErrors, "report_type")}
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                {REPORT_TYPES.map((type) => {
                  const selected = reportType === type;
                  return (
                    <label
                      key={type}
                      className={cn(
                        "flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition-colors",
                        selected
                          ? "border-brand bg-brand-soft/60"
                          : "border-border bg-white hover:border-border-strong"
                      )}
                    >
                      <input
                        type="radio"
                        name="report_type"
                        value={type}
                        checked={selected}
                        onChange={() => setReportType(type)}
                        className="mt-0.5 accent-brand"
                      />
                      <div>
                        <p className="text-xs font-semibold text-ink">
                          {REPORT_TYPE_LABELS[type]}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
                          {REPORT_TYPE_DESCRIPTIONS[type]}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </Field>

            <Field
              label="Deskripsi Kondisi"
              htmlFor="report-description"
              required
              hint={`${description.length} karakter — jelaskan kondisi yang Anda temui di lokasi.`}
              error={extractFirstValidationError(fieldErrors, "description")}
            >
              <Textarea
                id="report-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contoh: Keran sebelah kanan bocor sehingga air tidak keluar dengan normal sejak pagi..."
                hasError={Boolean(fieldErrors.description)}
              />
            </Field>

            <Field
              label="Foto Pendukung (Opsional)"
              hint="Format JPG, PNG, atau WebP maksimal 2 MB."
              error={extractFirstValidationError(fieldErrors, "photo")}
            >
              {photoPreview ? (
                <div className="relative overflow-hidden rounded-md border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoPreview}
                    alt="Pratinjau foto laporan"
                    className="max-h-60 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearPhoto}
                    aria-label="Hapus foto"
                    className="absolute top-2 right-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-ink shadow-sm hover:text-danger"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border-strong bg-canvas/60 px-4 py-7 text-center transition-colors hover:border-brand hover:bg-brand-soft/30">
                  <UploadCloud className="h-6 w-6 text-brand" />
                  <span className="text-xs font-medium text-ink">
                    Klik untuk memilih foto dari perangkat
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                </label>
              )}
            </Field>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-5">
              <Link
                href="/my-reports"
                className={buttonClassName({ variant: "outline" })}
              >
                Batal
              </Link>
              <Button
                type="submit"
                variant="primary"
                isLoading={submitting}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Kirim Laporan
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}

export default function CreateReportPage() {
  return (
    <UserShell
      title="Buat Laporan Kondisi"
      description="Bantu menjaga kualitas data RefillMap dengan melaporkan kendala aktual di lapangan."
    >
      <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-surface-muted" />}>
        <CreateReportForm />
      </Suspense>
    </UserShell>
  );
}
