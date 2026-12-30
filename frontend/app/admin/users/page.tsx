"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, Users } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useAuth } from "@/contexts/AuthContext";
import { useDebounce } from "@/hooks/useDebounce";
import { userService } from "@/services/user.service";
import { getErrorMessage } from "@/services/api";
import { formatDate } from "@/lib/utils";
import type { PaginationMeta, User, UserRole } from "@/types";

export default function AdminUsersPage() {
  const { isAdmin, isLoading: authLoading } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(searchInput, 350);
  const prevDebouncedSearchRef = useRef(debouncedSearch);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prevDebouncedSearchRef.current !== debouncedSearch) {
      prevDebouncedSearchRef.current = debouncedSearch;
      setPage(1);
    }
  }, [debouncedSearch]);

  const loadUsers = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await userService.list(
          {
            search: debouncedSearch.trim() || undefined,
            role: roleFilter || undefined,
            page,
            per_page: 15,
          },
          signal
        );
        setUsers(res.data);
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
    [debouncedSearch, roleFilter, page]
  );

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    const controller = new AbortController();
    void loadUsers(controller.signal);
    return () => controller.abort();
  }, [authLoading, isAdmin, loadUsers]);

  return (
    <AdminShell
      title="Direktori Pengguna"
      description="Daftar akun pengguna dan administrator yang terdaftar pada sistem."
    >
      <div className="mb-5 grid gap-2.5 rounded-2xl border border-border/90 bg-white p-3.5 sm:grid-cols-12 sm:gap-3 sm:p-4">
        <div className="relative sm:col-span-8">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama atau email pengguna..."
            aria-label="Cari nama atau email pengguna"
            className="rf-control h-10 pr-3 pl-9 text-sm"
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            aria-label="Filter peran pengguna"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as UserRole | "");
              setPage(1);
            }}
          >
            <option value="">Semua Peran</option>
            <option value="user">Pengguna</option>
            <option value="admin">Administrator</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Memuat data pengguna..." />
      ) : error ? (
        <ErrorState
          title="Data pengguna belum dapat dimuat"
          message={error}
          onRetry={() => void loadUsers()}
        />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Pengguna tidak ditemukan"
          description="Coba gunakan kata kunci nama atau email lain."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/90 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                  <tr>
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Peran</th>
                    <th className="px-4 py-3">Laporan</th>
                    <th className="px-4 py-3">Terdaftar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((entry) => (
                    <tr key={entry.id} className="hover:bg-canvas/40">
                      <td className="px-4 py-3.5 font-semibold text-ink">
                        {entry.name}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {entry.email}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={entry.role === "admin" ? "brand" : "neutral"}
                        >
                          {entry.role === "admin" ? "Admin" : "Pengguna"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary">
                        {entry.reports_count ?? 0}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-muted whitespace-nowrap">
                        {formatDate(entry.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {users.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-border/90 bg-white p-3.5 sm:p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {entry.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-secondary">
                      {entry.email}
                    </p>
                  </div>
                  <Badge variant={entry.role === "admin" ? "brand" : "neutral"}>
                    {entry.role === "admin" ? "Admin" : "Pengguna"}
                  </Badge>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-xs text-ink-muted">
                  <span>{entry.reports_count ?? 0} laporan</span>
                  <span>Terdaftar {formatDate(entry.created_at)}</span>
                </div>
              </div>
            ))}
          </div>

          {meta && (
            <Pagination meta={meta} onPageChange={setPage} className="mt-6" />
          )}
        </>
      )}
    </AdminShell>
  );
}
