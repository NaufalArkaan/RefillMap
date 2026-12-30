"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Droplets, Eye, EyeOff } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { ApiError } from "@/services/api";
import { extractFirstValidationError } from "@/lib/utils";

export default function RegisterPage() {
  const router = useRouter();
  const { register, isAuthenticated, isAdmin, isLoading } = useAuth();
  const toast = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(isAdmin ? "/admin" : "/dashboard");
    }
  }, [isLoading, isAuthenticated, isAdmin, router]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const clientErrors: Record<string, string[]> = {};
    if (!name.trim()) clientErrors.name = ["Nama lengkap wajib diisi."];
    if (!email.trim()) clientErrors.email = ["Email wajib diisi."];
    if (password.length < 8) {
      clientErrors.password = ["Kata sandi minimal 8 karakter."];
    } else if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      clientErrors.password = [
        "Kata sandi harus mengandung kombinasi huruf dan angka.",
      ];
    }
    if (password !== passwordConfirmation) {
      clientErrors.password_confirmation = ["Konfirmasi kata sandi tidak cocok."];
    }
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      const createdUser = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });

      toast.success(
        "Registrasi berhasil",
        "Akun Anda berhasil dibuat. Silakan masuk menggunakan email dan kata sandi Anda."
      );
      router.push(
        `/login?registered=1&email=${encodeURIComponent(createdUser.email)}`
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setFieldErrors(err.errors);
        setFormError(err.message);
      } else {
        setFormError("Gagal membuat akun. Silakan coba kembali.");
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
            Komunitas Air Minum Berkelanjutan
          </div>
          <p className="mt-5 font-display text-3xl leading-snug font-bold text-white">
            Mulai berkontribusi menjaga direktori tetap akurat.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#B9CFC3]">
            Dengan akun RefillMap, Anda dapat mengirim laporan kondisi lokasi,
            melampirkan foto pendukung, dan memantau progres tindak lanjutnya.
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
              Buat Akun Baru
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Daftarkan akun untuk melaporkan kondisi titik isi ulang. Setelah
              mendaftar, Anda akan diarahkan ke halaman masuk.
            </p>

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
                label="Nama Lengkap"
                htmlFor="register-name"
                required
                error={extractFirstValidationError(fieldErrors, "name")}
              >
                <Input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  hasError={Boolean(fieldErrors.name)}
                />
              </Field>

              <Field
                label="Email"
                htmlFor="register-email"
                required
                error={extractFirstValidationError(fieldErrors, "email")}
              >
                <Input
                  id="register-email"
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
                htmlFor="register-password"
                required
                hint="Minimal 8 karakter dengan kombinasi huruf dan angka."
                error={extractFirstValidationError(fieldErrors, "password")}
              >
                <div className="relative">
                  <Input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Buat kata sandi"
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

              <Field
                label="Konfirmasi Kata Sandi"
                htmlFor="register-password-confirmation"
                required
                error={extractFirstValidationError(
                  fieldErrors,
                  "password_confirmation"
                )}
              >
                <Input
                  id="register-password-confirmation"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  hasError={Boolean(fieldErrors.password_confirmation)}
                />
              </Field>

              <Button
                type="submit"
                isLoading={submitting}
                className="mt-2 w-full"
                size="lg"
              >
                Daftar Akun
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-ink-secondary">
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="font-semibold text-brand hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
