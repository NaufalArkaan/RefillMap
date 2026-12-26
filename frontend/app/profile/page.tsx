"use client";

import { useRouter } from "next/navigation";
import { LogOut, Mail, ShieldCheck, User as UserIcon, Calendar } from "lucide-react";
import { UserShell } from "@/components/layout/UserShell";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { formatDate } from "@/lib/utils";

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAdmin, logout } = useAuth();
  const toast = useToast();

  const handleLogout = async () => {
    await logout();
    toast.info("Berhasil keluar");
    router.push("/");
  };

  return (
    <UserShell
      title="Profil Akun"
      description="Informasi dasar akun RefillMap yang sedang aktif."
    >
      <div className="max-w-xl">
        <Card>
          <CardBody className="space-y-6">
            <div className="flex items-center gap-4 border-b border-border pb-5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                {isAdmin ? (
                  <ShieldCheck className="h-6 w-6" />
                ) : (
                  <UserIcon className="h-6 w-6" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl font-semibold text-ink">
                  {user?.name || "—"}
                </h2>
                <div className="mt-1">
                  <Badge variant={isAdmin ? "brand" : "neutral"}>
                    {isAdmin ? "Administrator" : "Pengguna Umum"}
                  </Badge>
                </div>
              </div>
            </div>

            <dl className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="flex items-center gap-2 text-ink-muted">
                  <Mail className="h-4 w-4" /> Email
                </dt>
                <dd className="font-medium text-ink">{user?.email || "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="flex items-center gap-2 text-ink-muted">
                  <Calendar className="h-4 w-4" /> Terdaftar sejak
                </dt>
                <dd className="font-medium text-ink">
                  {formatDate(user?.created_at)}
                </dd>
              </div>
            </dl>

            <div className="border-t border-border pt-5">
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                leftIcon={<LogOut className="h-4 w-4 text-danger" />}
                className="text-danger hover:border-danger-border hover:bg-danger-soft"
              >
                Keluar dari Akun
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </UserShell>
  );
}
