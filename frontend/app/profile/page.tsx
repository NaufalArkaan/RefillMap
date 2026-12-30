"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { UserShell } from "@/components/layout/UserShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClassName } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { authService } from "@/services/auth.service";
import { ApiError } from "@/services/api";
import { extractFirstValidationError, formatDate } from "@/lib/utils";

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAdmin, logout, updateUser } = useAuth();
  const toast = useToast();

  // Profile info form
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileFieldErrors, setProfileFieldErrors] = useState<
    Record<string, string[]>
  >({});

  // Password change form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<
    Record<string, string[]>
  >({});

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const handleProfileSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setProfileError(null);
    setProfileFieldErrors({});

    const clientErrors: Record<string, string[]> = {};
    if (!name.trim()) clientErrors.name = ["Nama lengkap wajib diisi."];
    if (!email.trim()) clientErrors.email = ["Email wajib diisi."];
    if (Object.keys(clientErrors).length > 0) {
      setProfileFieldErrors(clientErrors);
      return;
    }

    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        name: name.trim(),
        email: email.trim(),
      });
      updateUser(res.data);
      toast.success("Profil diperbarui", "Informasi akun Anda telah disimpan.");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setProfileFieldErrors(err.errors);
        setProfileError(err.message);
      } else {
        setProfileError("Gagal memperbarui profil. Silakan coba kembali.");
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordFieldErrors({});

    const clientErrors: Record<string, string[]> = {};
    if (!currentPassword) {
      clientErrors.current_password = ["Kata sandi saat ini wajib diisi."];
    }
    if (newPassword.length < 8) {
      clientErrors.password = ["Kata sandi baru minimal 8 karakter."];
    } else if (!/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      clientErrors.password = [
        "Kata sandi baru harus mengandung kombinasi huruf dan angka.",
      ];
    }
    if (newPassword !== confirmPassword) {
      clientErrors.password_confirmation = [
        "Konfirmasi kata sandi baru tidak cocok.",
      ];
    }
    if (Object.keys(clientErrors).length > 0) {
      setPasswordFieldErrors(clientErrors);
      return;
    }

    setSavingPassword(true);
    try {
      const res = await authService.updateProfile({
        name: (user?.name ?? name).trim(),
        email: (user?.email ?? email).trim(),
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      updateUser(res.data);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(
        "Kata sandi diperbarui",
        "Kata sandi akun Anda berhasil diubah."
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setPasswordFieldErrors(err.errors);
        setPasswordError(err.message);
      } else {
        setPasswordError("Gagal mengubah kata sandi. Silakan coba kembali.");
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info("Berhasil keluar", "Sesi akun Anda telah diakhiri.");
    router.push("/");
  };

  return (
    <UserShell
      title="Profil Saya"
      description="Kelola informasi akun dan keamanan kata sandi RefillMap Anda."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Account Summary */}
        <div className="lg:col-span-4">
          <Card>
            <CardBody className="space-y-5 p-4 sm:p-6">
              <div className="flex items-center gap-4 border-b border-border/80 pb-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand text-base font-bold text-white">
                  {isAdmin ? (
                    <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    getInitials(user?.name)
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg font-bold text-ink">
                    {user?.name || "—"}
                  </h2>
                  <div className="mt-1">
                    <Badge variant={isAdmin ? "brand" : "water"}>
                      {isAdmin ? "Administrator" : "Pengguna Terdaftar"}
                    </Badge>
                  </div>
                </div>
              </div>

              <dl className="space-y-3.5 text-sm">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <dt className="flex items-center gap-2 text-ink-muted">
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Email
                  </dt>
                  <dd className="min-w-0 break-all font-medium text-ink sm:truncate sm:text-right">
                    {user?.email || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-ink-muted">
                    <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Bergabung
                  </dt>
                  <dd className="font-medium text-ink">
                    {formatDate(user?.created_at)}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col gap-2 border-t border-border/80 pt-4">
                <Link
                  href={isAdmin ? "/admin" : "/my-reports"}
                  className={buttonClassName({
                    variant: "outline",
                    size: "sm",
                    className: "w-full",
                  })}
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  {isAdmin ? "Buka Panel Admin" : "Lihat Laporan Saya"}
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  leftIcon={<LogOut className="h-4 w-4 text-danger" />}
                  className="w-full text-danger hover:bg-danger-soft hover:text-danger"
                >
                  Keluar dari Akun
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Right Forms: Edit Profile + Change Password */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader className="flex items-center gap-2.5">
              <UserIcon className="h-4 w-4 text-brand" aria-hidden="true" />
              <h2 className="text-sm font-bold text-ink">Ubah Data Profil</h2>
            </CardHeader>
            <CardBody>
              {profileError && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-3 text-xs leading-relaxed text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              <form
                onSubmit={handleProfileSubmit}
                className="space-y-4"
                noValidate
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Nama Lengkap"
                    htmlFor="profile-name"
                    required
                    error={extractFirstValidationError(
                      profileFieldErrors,
                      "name"
                    )}
                  >
                    <Input
                      id="profile-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      hasError={Boolean(profileFieldErrors.name)}
                    />
                  </Field>

                  <Field
                    label="Email"
                    htmlFor="profile-email"
                    required
                    error={extractFirstValidationError(
                      profileFieldErrors,
                      "email"
                    )}
                  >
                    <Input
                      id="profile-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      hasError={Boolean(profileFieldErrors.email)}
                    />
                  </Field>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={savingProfile}
                    leftIcon={<Save className="h-3.5 w-3.5" />}
                    className="h-9 w-full sm:h-8 sm:w-auto"
                  >
                    Simpan Profil
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-brand" aria-hidden="true" />
                <h2 className="text-sm font-bold text-ink">Ubah Kata Sandi</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-brand"
              >
                {showPasswords ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Sembunyikan
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Tampilkan
                  </>
                )}
              </button>
            </CardHeader>
            <CardBody>
              {passwordError && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-3 text-xs leading-relaxed text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <form
                onSubmit={handlePasswordSubmit}
                className="space-y-4"
                noValidate
              >
                <Field
                  label="Kata Sandi Saat Ini"
                  htmlFor="profile-current-password"
                  required
                  error={extractFirstValidationError(
                    passwordFieldErrors,
                    "current_password"
                  )}
                >
                  <Input
                    id="profile-current-password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Masukkan kata sandi saat ini"
                    hasError={Boolean(passwordFieldErrors.current_password)}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Kata Sandi Baru"
                    htmlFor="profile-new-password"
                    required
                    hint="Min. 8 karakter kombinasi huruf dan angka."
                    error={extractFirstValidationError(
                      passwordFieldErrors,
                      "password"
                    )}
                  >
                    <Input
                      id="profile-new-password"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Buat kata sandi baru"
                      hasError={Boolean(passwordFieldErrors.password)}
                    />
                  </Field>

                  <Field
                    label="Konfirmasi Kata Sandi Baru"
                    htmlFor="profile-confirm-password"
                    required
                    error={extractFirstValidationError(
                      passwordFieldErrors,
                      "password_confirmation"
                    )}
                  >
                    <Input
                      id="profile-confirm-password"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi baru"
                      hasError={Boolean(
                        passwordFieldErrors.password_confirmation
                      )}
                    />
                  </Field>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    isLoading={savingPassword}
                    className="h-9 w-full sm:h-8 sm:w-auto"
                  >
                    Perbarui Kata Sandi
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </UserShell>
  );
}
