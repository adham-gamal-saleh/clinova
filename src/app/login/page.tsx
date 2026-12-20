"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const FEATURES = [
  "استقبال آلي للمرضى على واتساب مع حجز فعلي في الجدول",
  "جدول مواعيد ذكي يمنع التعارض ويحسب الأوقات المتاحة تلقائياً",
  "صندوق رسائل موحد وتقارير أداء لحظية للعيادة",
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitLogin(loginEmail: string, loginPassword: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "فشل تسجيل الدخول");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitLogin(email, password);
  }

  function handleDemoLogin() {
    setEmail("demo@clinova.ai");
    setPassword("Clinova@1234");
    void submitLogin("demo@clinova.ai", "Clinova@1234");
  }

  return (
    <div className="flex min-h-screen bg-cream">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-brand-chocolate p-10 text-ondark lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand/40 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-brand-gold/15 blur-3xl"
        />

        <BrandLogo size="md" tone="light" />

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-ondark">
            <Sparkles className="h-3.5 w-3.5 text-brand-gold" />
            Smart Clinic Management System
          </span>
          <h2 className="mt-4 text-3xl font-extrabold leading-snug">
            عيادتك في مكان واحد،
            <br />
            من أول رسالة حتى آخر موعد.
          </h2>
          <ul className="mt-8 space-y-4">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-3 text-sm leading-6">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-brand-gold" />
                <span className="text-ondark/90">{f}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-ondark/60">
          © {new Date().getFullYear()} CLINOVA — جميع الحقوق محفوظة
        </p>
      </aside>

      {/* Form */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="animate-fade-up w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <BrandLogo size="sm" />
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-brand"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              الرئيسية
            </Link>
          </div>

          <div className="hidden justify-end lg:flex">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-brand"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              العودة للرئيسية
            </Link>
          </div>

          <div className="card mt-4 p-7 sm:p-8">
            <h1 className="text-2xl font-extrabold text-ink">
              تسجيل دخول العيادة
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              أدخل بياناتك لإدارة جدول المواعيد ورسائل المرضى
            </p>

            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-brand/25 bg-sand px-4 py-3 text-sm font-bold text-brand-coffee transition hover:border-brand/50 hover:bg-brand/10 disabled:opacity-60"
            >
              <CalendarCheck className="h-4 w-4 text-brand" />
              دخول سريع بحساب المعاينة (عيادة النور)
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-line" />
              <span className="text-xs font-semibold text-muted">
                أو بحسابك
              </span>
              <div className="h-px flex-1 bg-line" />
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-brand-coffee/25 bg-sand px-3.5 py-2.5 text-sm font-semibold text-brand-chocolate"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label" htmlFor="login-email">
                  البريد الإلكتروني
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  dir="ltr"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="doctor@clinic.com"
                  className="input text-right"
                />
              </div>

              <div>
                <label className="label" htmlFor="login-password">
                  كلمة المرور
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  dir="ltr"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input text-right"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full !py-3"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                تسجيل الدخول
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              عيادتك غير مسجلة بعد؟{" "}
              <Link
                href="/register"
                className="font-bold text-brand hover:underline"
              >
                أنشئ حساباً جديداً
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
