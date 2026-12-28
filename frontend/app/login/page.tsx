"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, ArrowRight, AlertCircle } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { ApiError } from "@/services/api";
import { extractFirstValidationError } from "@/lib/utils";

function resolveSafeNextPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw.startsWith("/login") || raw.startsWith("/register")) return null;
  return raw;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated, isAdmin, isLoading } = useAuth();
  const toast = useToast();
  const nextPath = resolveSafeNextPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      const target =
        nextPath && (isAdmin || !nextPath.startsWith("/admin"))
          ? nextPath
          : isAdmin
            ? "/admin"
            : "/dashboard";
      router.replace(target);
    }
  }, [isLoading, isAuthenticated, isAdmin, nextPath, router]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const clientErrors: Record<string, string[]> = {};
    if (!email.trim()) clientErrors.email = ["Email wajib diisi."];
    if (!password) clientErrors.password = ["Kata sandi wajib diisi."];
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      toast.success("Berhasil masuk", `Selamat datang, ${user.name}.`);
      const target =
        nextPath && (user.role === "admin" || !nextPath.startsWith("/admin"))
          ? nextPath
          : user.role === "admin"
            ? "/admin"
            : "/dashboard";
      router.push(target);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setFieldErrors(err.errors);
        setFormError(err.message);
      } else {
        setFormError("Gagal masuk. Silakan coba kembali.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-12">
      {/* Left Brand Column */}
      <aside className="hidden flex-col justify-between bg-[#14261f] p-10 text-[#e7eee9] lg:col-span-5 lg:flex xl:p-14">
        <Link href="/" className="inline-flex items-center gap-2.5 text-white">
          <BrandMark tone="light" className="h-7 w-7" />
          <span className="font-display text-2xl font-semibold tracking-tight">
            RefillMap
          </span>
        </Link>

        <div>
          <p className="font-display text-3xl leading-snug font-semibold text-white">
            Bantu jaga akurasi titik isi ulang air minum di kota Anda.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#b9cdc0]">
            Masuk untuk melaporkan kondisi fasilitas, memantau status tindak
            lanjut laporan Anda, atau mengelola data direktori sebagai
            administrator.
          </p>
        </div>

        <p className="text-xs text-[#8ba594]">
          © {new Date().getFullYear()} RefillMap — Direktori Air Minum Terbuka
        </p>
      </aside>

      {/* Right Form Column */}
      <main className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mx-auto w-full max-w-md">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-ink lg:hidden"
          >
            <BrandMark className="h-7 w-7" />
            <span className="font-display text-xl font-semibold">RefillMap</span>
          </Link>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
            Masuk ke Akun
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Gunakan email dan kata sandi akun RefillMap Anda.
          </p>

          {formError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-md border border-danger-border bg-danger-soft px-3.5 py-3 text-xs leading-relaxed text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Field
              label="Email"
              htmlFor="login-email"
              required
              error={extractFirstValidationError(fieldErrors, "email")}
            >
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@contoh.com"
                hasError={Boolean(fieldErrors.email)}
              />
            </Field>

            <Field
              label="Kata Sandi"
              htmlFor="login-password"
              required
              error={extractFirstValidationError(fieldErrors, "password")}
            >
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  hasError={Boolean(fieldErrors.password)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </Field>

            <Button
              type="submit"
              isLoading={submitting}
              className="mt-2 w-full"
              size="lg"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Masuk
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-secondary">
            Belum memiliki akun?{" "}
            <Link
              href="/register"
              className="font-semibold text-brand hover:underline"
            >
              Daftar sekarang
            </Link>
          </p>

          <p className="mt-4 text-center text-xs text-ink-muted">
            <Link href="/explore" className="hover:text-ink hover:underline">
              ← Kembali menjelajahi direktori publik
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <LoginFormContent />
    </Suspense>
  );
}
