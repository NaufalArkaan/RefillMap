"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  MapPin,
  CheckCircle2,
  XCircle,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { CoordinatePicker } from "@/components/map/CoordinatePicker";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useDebounce } from "@/hooks/useDebounce";
import { locationService } from "@/services/location.service";
import { categoryService } from "@/services/category.service";
import { ApiError, getErrorMessage } from "@/services/api";
import { COMMON_FACILITIES, FACILITY_LABELS } from "@/lib/constants";
import { parseLatitude, parseLongitude } from "@/lib/geo";
import {
  extractFirstValidationError,
  formatCoordinates,
  resolveMediaUrl,
} from "@/lib/utils";
import type { Category, PaginationMeta, RefillPoint } from "@/types";

interface LocationFormState {
  category_id: string;
  name: string;
  description: string;
  address: string;
  latitude: string;
  longitude: string;
  operating_hours: string;
  facilities: string[];
  is_active: boolean;
  is_verified: boolean;
  image: File | null;
  remove_image: boolean;
}

const EMPTY_FORM: LocationFormState = {
  category_id: "",
  name: "",
  description: "",
  address: "",
  latitude: "",
  longitude: "",
  operating_hours: "",
  facilities: [],
  is_active: true,
  is_verified: true,
  image: null,
  remove_image: false,
};

export default function AdminLocationsPage() {
  const { isAdmin, isLoading: authLoading } = useAuth();
  const toast = useToast();

  const [locations, setLocations] = useState<RefillPoint[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [verifiedFilter, setVerifiedFilter] = useState("");
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(searchInput, 350);
  const prevDebouncedSearchRef = useRef(debouncedSearch);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RefillPoint | null>(null);
  const [form, setForm] = useState<LocationFormState>(EMPTY_FORM);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [customFacility, setCustomFacility] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [deleteTarget, setDeleteTarget] = useState<RefillPoint | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  useEffect(() => {
    if (prevDebouncedSearchRef.current !== debouncedSearch) {
      prevDebouncedSearchRef.current = debouncedSearch;
      setPage(1);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    const controller = new AbortController();
    setCategoriesError(null);
    categoryService
      .list({ per_page: 50 }, controller.signal)
      .then((res) => setCategories(res.data))
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setCategoriesError(getErrorMessage(err));
      });
    return () => controller.abort();
  }, [authLoading, isAdmin]);

  const loadLocations = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await locationService.list(
          {
            search: debouncedSearch.trim() || undefined,
            category_id: categoryFilter || undefined,
            is_active: activeFilter || undefined,
            is_verified: verifiedFilter || undefined,
            page,
            per_page: 10,
          },
          signal
        );
        setLocations(res.data);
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
    [debouncedSearch, categoryFilter, activeFilter, verifiedFilter, page]
  );

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    const controller = new AbortController();
    void loadLocations(controller.signal);
    return () => controller.abort();
  }, [authLoading, isAdmin, loadLocations]);

  const closeModal = () => {
    if (saving) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    setModalOpen(false);
  };

  const openCreateModal = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0] ? String(categories[0].id) : "",
    });
    setFieldErrors({});
    setCustomFacility("");
    setModalOpen(true);
  };

  const openEditModal = (loc: RefillPoint) => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    setEditing(loc);
    setForm({
      category_id: String(loc.category_id),
      name: loc.name,
      description: loc.description || "",
      address: loc.address,
      latitude: String(loc.latitude),
      longitude: String(loc.longitude),
      operating_hours: loc.operating_hours || "",
      facilities: Array.isArray(loc.facilities) ? [...loc.facilities] : [],
      is_active: loc.is_active,
      is_verified: loc.is_verified,
      image: null,
      remove_image: false,
    });
    setFieldErrors({});
    setCustomFacility("");
    setModalOpen(true);
  };

  const toggleFacility = (name: string) => {
    setForm((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(name)
        ? prev.facilities.filter((item) => item !== name)
        : [...prev.facilities, name],
    }));
  };

  const addCustomFacility = () => {
    const trimmed = customFacility.trim();
    if (!trimmed) return;
    if (!form.facilities.includes(trimmed)) {
      setForm((prev) => ({ ...prev, facilities: [...prev.facilities, trimmed] }));
    }
    setCustomFacility("");
  };

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    if (file && file.size > 2 * 1024 * 1024) {
      setFieldErrors((prev) => ({
        ...prev,
        image: ["Ukuran gambar maksimal 2 MB."],
      }));
      event.target.value = "";
      return;
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(file ? URL.createObjectURL(file) : null);
    setForm((prev) => ({ ...prev, image: file, remove_image: false }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldErrors({});

    const lat = parseLatitude(form.latitude);
    const lng = parseLongitude(form.longitude);

    const clientErrors: Record<string, string[]> = {};
    if (!form.category_id) clientErrors.category_id = ["Kategori wajib dipilih."];
    if (!form.name.trim()) clientErrors.name = ["Nama lokasi wajib diisi."];
    if (!form.address.trim()) clientErrors.address = ["Alamat wajib diisi."];
    if (lat === null) {
      clientErrors.latitude = ["Pilih titik di peta atau isi latitude antara -90 dan 90."];
    }
    if (lng === null) {
      clientErrors.longitude = ["Pilih titik di peta atau isi longitude antara -180 dan 180."];
    }
    if (lat === null || lng === null || Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category_id: Number(form.category_id),
        name: form.name.trim(),
        description: form.description.trim() || null,
        address: form.address.trim(),
        latitude: lat,
        longitude: lng,
        operating_hours: form.operating_hours.trim() || null,
        facilities: form.facilities,
        is_active: form.is_active,
        is_verified: form.is_verified,
        image: form.image || undefined,
        remove_image: editing ? form.remove_image && !form.image : undefined,
      };

      if (editing) {
        await locationService.update(editing.id, payload);
        toast.success("Lokasi diperbarui", form.name);
      } else {
        await locationService.create(payload);
        toast.success("Lokasi ditambahkan", form.name);
      }
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
      setModalOpen(false);
      await loadLocations();
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        setFieldErrors(err.errors);
      }
      toast.error("Gagal menyimpan lokasi", getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await locationService.remove(deleteTarget.id);
      toast.success("Lokasi dihapus", deleteTarget.name);
      setDeleteTarget(null);
      if (locations.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      } else {
        await loadLocations();
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError && err.status === 409
          ? "Lokasi tidak dapat dihapus"
          : "Gagal menghapus lokasi",
        getErrorMessage(err)
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminShell
      title="Manajemen Lokasi"
      description="Tambah, perbarui, verifikasi, dan atur status operasional titik isi ulang."
      actions={
        <Button
          variant="primary"
          size="sm"
          onClick={openCreateModal}
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          className="h-9 w-full sm:h-8 sm:w-auto"
        >
          Tambah Lokasi
        </Button>
      }
    >
      {/* Filters */}
      <div className="mb-5 grid grid-cols-2 gap-2.5 rounded-2xl border border-border/90 bg-white p-3.5 sm:gap-3 sm:p-4 md:grid-cols-12">
        <div className="relative col-span-2 md:col-span-5">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama atau alamat lokasi..."
            aria-label="Cari nama atau alamat lokasi"
            className="rf-control h-10 pr-3 pl-9 text-sm"
          />
        </div>
        <div className="col-span-2 md:col-span-3">
          <Select
            aria-label="Filter kategori"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="col-span-1 md:col-span-2">
          <Select
            aria-label="Filter status aktif"
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs sm:text-sm"
          >
            <option value="">Status: Semua</option>
            <option value="true">Aktif</option>
            <option value="false">Nonaktif</option>
          </Select>
        </div>
        <div className="col-span-1 md:col-span-2">
          <Select
            aria-label="Filter verifikasi"
            value={verifiedFilter}
            onChange={(e) => {
              setVerifiedFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs sm:text-sm"
          >
            <option value="">Verifikasi</option>
            <option value="true">Terverifikasi</option>
            <option value="false">Belum Verifikasi</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Memuat data lokasi..." />
      ) : error ? (
        <ErrorState
          title="Gagal memuat lokasi"
          message={error}
          onRetry={() => void loadLocations()}
        />
      ) : locations.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-5 w-5" />}
          title="Tidak ada lokasi ditemukan"
          description="Tambahkan lokasi refill station baru atau ubah filter pencarian."
          action={
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              Tambah Lokasi
            </Button>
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
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Koordinat</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {locations.map((loc) => (
                    <tr key={loc.id} className="hover:bg-canvas/40">
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="truncate font-semibold text-ink">
                          {loc.name}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                          {loc.address}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {loc.category?.name || "—"}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                        {formatCoordinates(loc.latitude, loc.longitude, 5)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant={loc.is_active ? "brand" : "danger"} dot>
                            {loc.is_active ? "Aktif" : "Nonaktif"}
                          </Badge>
                          <Badge variant={loc.is_verified ? "water" : "amber"}>
                            {loc.is_verified ? "Terverifikasi" : "Menunggu"}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(loc)}
                            aria-label={`Edit ${loc.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(loc)}
                            aria-label={`Hapus ${loc.name}`}
                            className="text-danger hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {locations.map((loc) => (
              <div
                key={loc.id}
                className="rounded-2xl border border-border/90 bg-white p-3.5 sm:p-4"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={loc.is_active ? "brand" : "danger"} dot>
                    {loc.is_active ? "Aktif" : "Nonaktif"}
                  </Badge>
                  <Badge variant={loc.is_verified ? "water" : "amber"}>
                    {loc.is_verified ? "Terverifikasi" : "Menunggu"}
                  </Badge>
                  {loc.category?.name && (
                    <Badge variant="neutral">{loc.category.name}</Badge>
                  )}
                </div>
                <p className="mt-2.5 text-sm font-semibold text-ink">{loc.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                  {loc.address}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
                  {formatCoordinates(loc.latitude, loc.longitude, 5)}
                </p>
                <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-border pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditModal(loc)}
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    className="h-9 w-full"
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(loc)}
                    className="h-9 w-full text-danger hover:bg-danger-soft"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Hapus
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

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editing ? "Edit Lokasi Refill" : "Tambah Lokasi Baru"}
        description="Klik peta untuk mengisi koordinat latitude & longitude secara otomatis."
        size="xl"
        preventClose={saving}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={closeModal}
              disabled={saving}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="admin-location-form"
              isLoading={saving}
            >
              {editing ? "Simpan Perubahan" : "Simpan Lokasi"}
            </Button>
          </>
        }
      >
        <form id="admin-location-form" onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Nama Lokasi"
              htmlFor="loc-name"
              required
              error={extractFirstValidationError(fieldErrors, "name")}
            >
              <Input
                id="loc-name"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Contoh: Refill Station Taman Kota"
                hasError={Boolean(fieldErrors.name)}
              />
            </Field>

            <Field
              label="Kategori"
              htmlFor="loc-category"
              required
              error={
                extractFirstValidationError(fieldErrors, "category_id") ||
                (categoriesError ? `Kategori gagal dimuat: ${categoriesError}` : undefined)
              }
            >
              <Select
                id="loc-category"
                value={form.category_id}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category_id: e.target.value }))
                }
                hasError={Boolean(fieldErrors.category_id)}
              >
                <option value="">Pilih kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field
            label="Alamat Lengkap"
            htmlFor="loc-address"
            required
            error={extractFirstValidationError(fieldErrors, "address")}
          >
            <Textarea
              id="loc-address"
              rows={2}
              value={form.address}
              onChange={(e) =>
                setForm((p) => ({ ...p, address: e.target.value }))
              }
              placeholder="Jalan, kelurahan, kecamatan, kota"
              hasError={Boolean(fieldErrors.address)}
            />
          </Field>

          <Field
            label="Deskripsi"
            htmlFor="loc-desc"
            error={extractFirstValidationError(fieldErrors, "description")}
          >
            <Textarea
              id="loc-desc"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Informasi tambahan mengenai titik air minum"
            />
          </Field>

          {/* Interactive Map Coordinate Picker */}
          <div className="space-y-3">
            <CoordinatePicker
              latitude={parseLatitude(form.latitude)}
              longitude={parseLongitude(form.longitude)}
              onChange={({ latitude, longitude }) =>
                setForm((p) => ({
                  ...p,
                  latitude: String(latitude),
                  longitude: String(longitude),
                }))
              }
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              <Field
                label="Latitude"
                htmlFor="loc-lat"
                required
                error={extractFirstValidationError(fieldErrors, "latitude")}
              >
                <Input
                  id="loc-lat"
                  className="font-mono text-xs"
                  value={form.latitude}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, latitude: e.target.value }))
                  }
                  hasError={Boolean(fieldErrors.latitude)}
                />
              </Field>
              <Field
                label="Longitude"
                htmlFor="loc-lng"
                required
                error={extractFirstValidationError(fieldErrors, "longitude")}
              >
                <Input
                  id="loc-lng"
                  className="font-mono text-xs"
                  value={form.longitude}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, longitude: e.target.value }))
                  }
                  hasError={Boolean(fieldErrors.longitude)}
                />
              </Field>
              <div className="col-span-2 sm:col-span-1">
                <Field
                  label="Jam Operasional"
                  htmlFor="loc-hours"
                  error={extractFirstValidationError(fieldErrors, "operating_hours")}
                >
                  <Input
                    id="loc-hours"
                    value={form.operating_hours}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, operating_hours: e.target.value }))
                    }
                    placeholder="07:00 - 20:00"
                  />
                </Field>
              </div>
            </div>
          </div>

          {/* Facilities */}
          <Field label="Fasilitas">
            <div className="flex flex-wrap gap-1.5">
              {COMMON_FACILITIES.map((item) => {
                const active = form.facilities.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleFacility(item)}
                    className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "border-brand bg-brand-soft text-brand"
                        : "border-border bg-white text-ink-secondary hover:bg-surface-muted"
                    }`}
                  >
                    {FACILITY_LABELS[item] || item}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              <Input
                aria-label="Tambah fasilitas lain"
                value={customFacility}
                onChange={(e) => setCustomFacility(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomFacility();
                  }
                }}
                placeholder="Tambah fasilitas lain..."
                className="h-9 text-xs"
              />
              <Button variant="outline" size="sm" onClick={addCustomFacility}>
                Tambah
              </Button>
            </div>
            {form.facilities.some((f) => !COMMON_FACILITIES.includes(f)) && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {form.facilities
                  .filter((f) => !COMMON_FACILITIES.includes(f))
                  .map((f) => (
                    <span
                      key={f}
                      className="inline-flex items-center gap-1 rounded-md border border-brand-soft-border bg-brand-soft px-2 py-0.5 text-xs text-brand"
                    >
                      {f}
                      <button
                        type="button"
                        onClick={() => toggleFacility(f)}
                        aria-label={`Hapus ${f}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
              </div>
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Foto Lokasi (Opsional)"
              htmlFor="loc-image"
              hint="JPG, PNG, atau WebP maks 2 MB."
              error={extractFirstValidationError(fieldErrors, "image")}
            >
              <div className="space-y-2.5">
                {imagePreview ? (
                  <div className="relative overflow-hidden rounded-md border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt="Pratinjau foto lokasi baru"
                      className="max-h-36 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(imagePreview);
                        setImagePreview(null);
                        setForm((p) => ({ ...p, image: null }));
                      }}
                      aria-label="Hapus pratinjau foto"
                      className="absolute top-2 right-2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/95 text-ink shadow-sm hover:text-danger"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : editing &&
                  resolveMediaUrl(editing.image) &&
                  !form.remove_image ? (
                  <div className="space-y-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveMediaUrl(editing.image)!}
                      alt={editing.name}
                      className="max-h-36 w-full rounded-md border border-border object-cover"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setForm((p) => ({ ...p, remove_image: true }))}
                      className="text-danger hover:bg-danger-soft"
                    >
                      Hapus Foto Saat Ini
                    </Button>
                  </div>
                ) : null}
                <input
                  id="loc-image"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="block w-full text-xs text-ink-secondary file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-border-strong file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink hover:file:bg-surface-muted"
                />
              </div>
            </Field>

            <div className="flex flex-wrap items-center gap-4 pt-5">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, is_active: e.target.checked }))
                  }
                  className="h-4 w-4 accent-brand"
                />
                {form.is_active ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-danger" />
                )}
                Status Aktif
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.is_verified}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, is_verified: e.target.checked }))
                  }
                  className="h-4 w-4 accent-water"
                />
                Terverifikasi Publik
              </label>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Lokasi?"
        message={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus "${deleteTarget.name}"? Lokasi yang masih memiliki laporan terkait akan ditolak oleh server.`
            : ""
        }
        confirmLabel="Ya, Hapus"
        isLoading={deleting}
      />
    </AdminShell>
  );
}
