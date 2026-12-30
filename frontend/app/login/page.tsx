"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
} from "lucide-react";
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
  const justRegistered = searchParams.get("registered") === "1";
  const registeredEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(registeredEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (registeredEmail && !email) {
      setEmail(registeredEmail);
    }
  }, [registeredEmail, email]);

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
      {/* Left Eco-Tech Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#063B38] via-[#064A45] to-[#087D70] p-10 text-[#E6F4F1] lg:col-span-5 lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#13B8A6]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#087D70]/35 blur-3xl"
        />

        <Link
          href="/"
          className="relative z-10 inline-flex items-center gap-2.5 text-white"
        >
          <BrandMark tone="light" className="h-7 w-7" />
          <span className="font-display text-xl font-bold tracking-tight">
            RefillMap
          </span>
        </Link>

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-medium text-[#C8DFD3]">
            <Droplets className="h-3.5 w-3.5 text-[#7DD3FC]" aria-hidden="true" />
            Akses Akun RefillMap
          </div>
          <p className="mt-5 font-display text-3xl leading-snug font-bold text-white">
            Bantu jaga akurasi titik isi ulang air minum di kota Anda.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#B9CFC3]">
            Masuk untuk melaporkan kondisi fasilitas, memantau status tindak
            lanjut laporan Anda, atau mengelola data direktori sebagai
            administrator.
          </p>
        </div>

        <p className="relative z-10 text-xs text-[#8BA89A]">
          © {new Date().getFullYear()} RefillMap
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mx-auto w-full max-w-md">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-ink lg:hidden"
          >
            <BrandMark className="h-7 w-7" />
            <span className="font-display text-lg font-bold">RefillMap</span>
          </Link>

          <div className="rounded-2xl border border-border/90 bg-white p-6 sm:p-8">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Masuk ke Akun
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Gunakan email dan kata sandi akun RefillMap Anda.
            </p>

            {justRegistered && !formError && (
              <div
                role="status"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand-soft-border bg-brand-soft px-3.5 py-3 text-xs leading-relaxed text-brand"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong className="font-semibold">Registrasi berhasil!</strong>{" "}
                  Akun Anda telah dibuat. Silakan masuk menggunakan email dan
                  kata sandi Anda.
                </span>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-3 text-xs leading-relaxed text-danger"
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
                    aria-label={
                      showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"
                    }
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-ink-muted hover:text-ink"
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
              >
                Masuk
              </Button>
            </form>
          </div>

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
