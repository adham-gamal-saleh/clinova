"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  Sparkles,
  UserPlus,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const STEP_POINTS = [
  "أنشئ حساب عيادتك في أقل من دقيقة",
  "أضف أطباءك وخدماتك وأسعارها",
  "شارك رابط الحجز أو اربط واتساب وابدأ الاستقبال الآلي",
];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    clinicName: "",
    specialty: "عيادة جلدية وتجميل",
    city: "القاهرة",
    phone: "",
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "تعذر إنشاء الحساب");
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

  return (
    <div className="flex min-h-screen bg-cream">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden w-[40%] flex-col justify-between overflow-hidden bg-brand-chocolate p-10 text-ondark lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/40 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-brand-gold/15 blur-3xl"
        />

        <BrandLogo size="md" tone="light" />

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-ondark">
            <Sparkles className="h-3.5 w-3.5 text-brand-gold" />
            انضم إلى CLINOVA
          </span>
          <h2 className="mt-4 text-3xl font-extrabold leading-snug">
            ابدأ رحلتك نحو
            <br />
            إدارة أذكى لعيادتك.
          </h2>
          <ul className="mt-8 space-y-4">
            {STEP_POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-sm leading-6">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-brand-gold" />
                <span className="text-ondark/90">{p}</span>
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
        <div className="animate-fade-up w-full max-w-xl">
          <div className="mb-6 flex items-center justify-between lg:hidden">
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
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sand text-brand">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-2xl font-extrabold text-ink">
                  تسجيل عيادة جديدة
                </h1>
                <p className="mt-1 text-sm text-muted">
                  أنشئ حساب عيادتك وابدأ بتنظيم المواعيد والرد التلقائي
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-xl border border-brand-coffee/25 bg-sand px-3.5 py-2.5 text-sm font-semibold text-brand-chocolate"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="reg-clinic">
                    اسم العيادة / المركز
                  </label>
                  <input
                    id="reg-clinic"
                    type="text"
                    required
                    minLength={2}
                    value={form.clinicName}
                    onChange={(e) =>
                      setForm({ ...form, clinicName: e.target.value })
                    }
                    placeholder="عيادة الشفاء التخصصية"
                    className="input"
                  />
                </div>

                <div>
                  <label className="label" htmlFor="reg-specialty">
                    التخصص
                  </label>
                  <input
                    id="reg-specialty"
                    type="text"
                    required
                    value={form.specialty}
                    onChange={(e) =>
                      setForm({ ...form, specialty: e.target.value })
                    }
                    className="input"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="reg-city">
                    المدينة
                  </label>
                  <input
                    id="reg-city"
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="input"
                  />
                </div>

                <div>
                  <label className="label" htmlFor="reg-phone">
                    رقم الهاتف (اختياري)
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    dir="ltr"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="01012345678"
                    className="input text-right"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="reg-name">
                  اسم الطبيب / المسؤول
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="د. محمد علي"
                  className="input"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="reg-email">
                    البريد الإلكتروني
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    dir="ltr"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="doctor@clinic.com"
                    className="input text-right"
                  />
                </div>

                <div>
                  <label className="label" htmlFor="reg-password">
                    كلمة المرور
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={6}
                    dir="ltr"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder="6 أحرف على الأقل"
                    className="input text-right"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full !py-3"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                إنشاء الحساب والانتقال للوحة التحكم
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              لديك حساب بالفعل؟{" "}
              <Link
                href="/login"
                className="font-bold text-brand hover:underline"
              >
                سجل الدخول
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
