"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Search, Pencil, Trash2, Tags } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useToast } from "@/contexts/ToastContext";
import { useDebounce } from "@/hooks/useDebounce";
import { categoryService } from "@/services/category.service";
import { ApiError, getErrorMessage } from "@/services/api";
import { extractFirstValidationError } from "@/lib/utils";
import type { Category, PaginationMeta } from "@/types";

export default function AdminCategoriesPage() {
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(searchInput, 350);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await categoryService.list({
        search: debouncedSearch.trim() || undefined,
        page,
        per_page: 15,
      });
      setCategories(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const openCreateModal = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || "");
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    if (!name.trim()) {
      setFieldErrors({ name: ["Nama kategori wajib diisi."] });
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await categoryService.update(editing.id, {
          name: name.trim(),
          description: description.trim() || null,
        });
        toast.success("Kategori diperbarui", name.trim());
      } else {
        await categoryService.create({
          name: name.trim(),
          description: description.trim() || null,
        });
        toast.success("Kategori ditambahkan", name.trim());
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        setFieldErrors(err.errors);
      }
      toast.error("Gagal menyimpan kategori", getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.remove(deleteTarget.id);
      toast.success("Kategori dihapus", deleteTarget.name);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      toast.error(
        err instanceof ApiError && err.status === 409
          ? "Kategori masih digunakan"
          : "Gagal menghapus kategori",
        getErrorMessage(err)
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminShell
      title="Manajemen Kategori"
      description="Kelompokkan lokasi refill station berdasarkan jenis fasilitas."
      actions={
        <Button
          variant="primary"
          size="sm"
          onClick={openCreateModal}
          leftIcon={<Plus className="h-3.5 w-3.5" />}
        >
          Tambah Kategori
        </Button>
      }
    >
      <div className="mb-5 rounded-lg border border-border bg-white p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama atau deskripsi kategori..."
            className="rf-control h-10 pr-3 pl-9 text-sm"
          />
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Memuat data kategori..." />
      ) : error ? (
        <ErrorState
          title="Gagal memuat kategori"
          message={error}
          onRetry={loadCategories}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-5 w-5" />}
          title="Belum ada kategori"
          description="Tambahkan kategori pertama untuk mulai mengklasifikasikan lokasi."
          action={
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              Tambah Kategori
            </Button>
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-border bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                  <tr>
                    <th className="px-4 py-3">Nama Kategori</th>
                    <th className="px-4 py-3">Slug</th>
                    <th className="px-4 py-3">Jumlah Lokasi</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-canvas/40">
                      <td className="max-w-sm px-4 py-3.5">
                        <p className="font-semibold text-ink">{cat.name}</p>
                        {cat.description && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                            {cat.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-muted whitespace-nowrap">
                        {cat.slug}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="brand">
                          {cat.refill_points_count ?? 0} lokasi
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(cat)}
                            aria-label={`Edit ${cat.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(cat)}
                            aria-label={`Hapus ${cat.name}`}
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

          {meta && (
            <Pagination meta={meta} onPageChange={setPage} className="mt-6" />
          )}
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Kategori" : "Tambah Kategori"}
        description="Slug URL akan dibuat secara otomatis oleh backend."
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="admin-category-form"
              isLoading={saving}
            >
              {editing ? "Simpan Perubahan" : "Simpan Kategori"}
            </Button>
          </>
        }
      >
        <form id="admin-category-form" onSubmit={handleSubmit} className="space-y-4">
          <Field
            label="Nama Kategori"
            htmlFor="cat-name"
            required
            error={extractFirstValidationError(fieldErrors, "name")}
          >
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Campus Refill Station"
              hasError={Boolean(fieldErrors.name)}
            />
          </Field>

          <Field
            label="Deskripsi"
            htmlFor="cat-desc"
            error={extractFirstValidationError(fieldErrors, "description")}
          >
            <Textarea
              id="cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Penjelasan singkat kategori lokasi ini"
            />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Kategori?"
        message={
          deleteTarget
            ? `Hapus kategori "${deleteTarget.name}"? Kategori yang masih dipakai oleh lokasi akan ditolak oleh server.`
            : ""
        }
        confirmLabel="Ya, Hapus"
        isLoading={deleting}
      />
    </AdminShell>
  );
}
