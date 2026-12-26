"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Users } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/States";
import { useDebounce } from "@/hooks/useDebounce";
import { userService } from "@/services/user.service";
import { getErrorMessage } from "@/services/api";
import { formatDate } from "@/lib/utils";
import type { PaginationMeta, User } from "@/types";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(searchInput, 350);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await userService.list({
        search: debouncedSearch.trim() || undefined,
        page,
        per_page: 15,
      });
      setUsers(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  return (
    <AdminShell
      title="Direktori Pengguna"
      description="Daftar akun pengguna dan administrator yang terdaftar pada sistem."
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
            placeholder="Cari nama atau email pengguna..."
            className="rf-control h-10 pr-3 pl-9 text-sm"
          />
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Memuat data pengguna..." />
      ) : error ? (
        <ErrorState
          title="Data pengguna belum dapat dimuat"
          message={error}
          onRetry={loadUsers}
        />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Pengguna tidak ditemukan"
          description="Coba gunakan kata kunci nama atau email lain."
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-border bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                  <tr>
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Peran</th>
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
                      <td className="px-4 py-3.5 text-xs text-ink-muted whitespace-nowrap">
                        {formatDate(entry.created_at)}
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
    </AdminShell>
  );
}
