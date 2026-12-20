"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  Loader2,
  MessageSquare,
  Save,
  Wallet,
  X,
} from "lucide-react";
import {
  DEFAULT_WEEKLY_SCHEDULE,
  parseWeeklySchedule,
  WEEKDAY_ARABIC_LABELS,
  WeekdayKey,
  WeeklySchedule,
} from "@/lib/schedule";

interface ClinicResponse {
  clinic: {
    id: string;
    slug: string;
    name: string;
    specialty: string;
    phone: string | null;
    address: string | null;
    city: string;
    currency: string;
    slotDurationMinutes: number;
    workingHoursJson: string;
    aiTone: "egyptian_friendly" | "gulf_formal" | "msa";
    aiInstructions: string;
    aiEnabled: boolean;
    whatsappPhoneNumberId: string | null;
    whatsappVerifyToken: string | null;
    hasWhatsappAccessToken: boolean;
  };
}

const WEEKDAYS_ORDER: WeekdayKey[] = [
  "sat",
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
];

type Notice = { type: "success" | "error"; text: string } | null;

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [webhookBaseUrl, setWebhookBaseUrl] = useState("");
  const [clinicSlug, setClinicSlug] = useState("");
  const [copiedBookingLink, setCopiedBookingLink] = useState(false);

  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [currency, setCurrency] = useState("EGP");
  const [slotDurationMinutes, setSlotDurationMinutes] = useState(30);
  const [schedule, setSchedule] = useState<WeeklySchedule>(
    DEFAULT_WEEKLY_SCHEDULE
  );
  const [aiTone, setAiTone] = useState<
    "egyptian_friendly" | "gulf_formal" | "msa"
  >("egyptian_friendly");
  const [aiInstructions, setAiInstructions] = useState("");
  const [aiEnabled, setAiEnabled] = useState(true);

  const [waPhoneId, setWaPhoneId] = useState("");
  const [waAccessToken, setWaAccessToken] = useState("");
  const [hasWaToken, setHasWaToken] = useState(false);
  const [waVerifyToken, setWaVerifyToken] = useState("");

  async function loadSettings() {
    setLoadError("");
    try {
      const res = await fetch("/api/clinic");
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as ClinicResponse;
      if (data.clinic) {
        const c = data.clinic;
        setClinicSlug(c.slug);
        setName(c.name);
        setSpecialty(c.specialty);
        setPhone(c.phone || "");
        setAddress(c.address || "");
        setCity(c.city);
        setCurrency(c.currency);
        setSlotDurationMinutes(c.slotDurationMinutes);
        setSchedule(parseWeeklySchedule(c.workingHoursJson));
        setAiTone(c.aiTone);
        setAiInstructions(c.aiInstructions || "");
        setAiEnabled(c.aiEnabled);
        setWaPhoneId(c.whatsappPhoneNumberId || "");
        setWaVerifyToken(c.whatsappVerifyToken || "");
        setHasWaToken(c.hasWhatsappAccessToken);
      }
    } catch {
      setLoadError("تعذر تحميل إعدادات العيادة. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      setWebhookBaseUrl(window.location.origin);
    }
    void loadSettings();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/clinic", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          specialty,
          phone: phone || null,
          address: address || null,
          city,
          currency,
          slotDurationMinutes: Number(slotDurationMinutes),
          workingHoursJson: JSON.stringify(schedule),
          aiTone,
          aiInstructions,
          aiEnabled,
          whatsappPhoneNumberId: waPhoneId || null,
          whatsappAccessToken: waAccessToken || undefined,
          whatsappVerifyToken: waVerifyToken || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({
          type: "error",
          text: data.error || "تعذر حفظ الإعدادات، راجع البيانات وحاول مرة أخرى",
        });
        return;
      }
      setNotice({ type: "success", text: "تم حفظ إعدادات العيادة بنجاح!" });
      if (waAccessToken) {
        setHasWaToken(true);
        setWaAccessToken("");
      }
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setSaving(false);
    }
  }

  async function copyBookingLink() {
    if (!clinicSlug || !webhookBaseUrl) return;
    try {
      await navigator.clipboard.writeText(`${webhookBaseUrl}/book/${clinicSlug}`);
      setCopiedBookingLink(true);
      window.setTimeout(() => setCopiedBookingLink(false), 1800);
    } catch {
      setNotice({ type: "error", text: "تعذر نسخ الرابط، انسخه يدوياً" });
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card space-y-3 p-6">
            <div className="h-6 w-40 animate-pulse rounded-lg bg-sand" />
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="h-11 animate-pulse rounded-xl bg-sand" />
              <div className="h-11 animate-pulse rounded-xl bg-sand" />
              <div className="h-11 animate-pulse rounded-xl bg-sand" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card flex flex-col items-center gap-3 py-14 text-center">
        <AlertCircle className="h-8 w-8 text-brand" />
        <p className="text-sm font-semibold text-muted">{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void loadSettings();
          }}
          className="btn-secondary"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="section-label">إدارة العيادة</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
            إعدادات العيادة والربط
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            اضبط ساعات العمل، نبرة الرد التلقائي، وبيانات Meta WhatsApp Cloud API
          </p>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          حفظ الإعدادات
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
            notice.type === "success"
              ? "border-brand-green/25 bg-brand-green/10 text-brand-green"
              : "border-brand-coffee/25 bg-sand text-brand-chocolate"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span className="flex-1">{notice.text}</span>
          <button
            type="button"
            aria-label="إغلاق التنبيه"
            onClick={() => setNotice(null)}
            className="text-current/60 hover:text-current"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Booking link */}
      <div className="rounded-2xl border border-brand/20 bg-sand p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 font-extrabold text-ink">
              <Link2 className="h-4 w-4 text-brand" />
              رابط الحجز الخاص بالعيادة
            </h2>
            <p className="mt-1 text-xs text-muted">
              شارك الرابط مع المرضى ليحجزوا مباشرة بدون إنشاء حساب
            </p>
            <p
              dir="ltr"
              className="mt-3 break-all text-left text-sm font-bold text-brand"
            >
              {webhookBaseUrl && clinicSlug
                ? `${webhookBaseUrl}/book/${clinicSlug}`
                : "جارٍ تجهيز الرابط..."}
            </p>
          </div>
          <button
            type="button"
            disabled={!clinicSlug || !webhookBaseUrl}
            onClick={() => void copyBookingLink()}
            className="btn-dark"
          >
            {copiedBookingLink ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copiedBookingLink ? "تم النسخ" : "نسخ رابط الحجز"}
          </button>
        </div>
      </div>

      {/* Clinic Info */}
      <div className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
          <Building2 className="h-5 w-5 text-brand" />
          بيانات العيادة
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="label" htmlFor="set-name">
              اسم العيادة
            </label>
            <input
              id="set-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="set-specialty">
              التخصص
            </label>
            <input
              id="set-specialty"
              type="text"
              required
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="set-phone">
              الهاتف
            </label>
            <input
              id="set-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="set-city">
              المدينة
            </label>
            <input
              id="set-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="set-address">
              العنوان التفصيلي
            </label>
            <input
              id="set-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="set-currency">
              العملة
            </label>
            <select
              id="set-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="input"
            >
              <option value="EGP">جنيه مصري (EGP)</option>
              <option value="SAR">ريال سعودي (SAR)</option>
              <option value="AED">درهم إماراتي (AED)</option>
              <option value="USD">دولار (USD)</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="set-slot">
              مدة الكشف الافتراضية (دقيقة)
            </label>
            <input
              id="set-slot"
              type="number"
              min={10}
              max={120}
              value={slotDurationMinutes}
              onChange={(e) => setSlotDurationMinutes(Number(e.target.value))}
              className="input"
            />
          </div>
        </div>
      </div>

      {/* Weekly Schedule */}
      <div className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
          <CalendarClock className="h-5 w-5 text-brand" />
          مواعيد العمل الأسبوعية
        </h2>
        <div className="mt-4 space-y-2.5">
          {WEEKDAYS_ORDER.map((day) => {
            const cfg = schedule[day];
            return (
              <div
                key={day}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-cream/60 px-4 py-2.5"
              >
                <label className="flex items-center gap-2.5 text-sm font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={cfg.enabled}
                    onChange={(e) =>
                      setSchedule({
                        ...schedule,
                        [day]: { ...cfg, enabled: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-brand"
                  />
                  {WEEKDAY_ARABIC_LABELS[day]}
                </label>

                {cfg.enabled ? (
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <span>من</span>
                    <input
                      type="time"
                      aria-label={`وقت الفتح يوم ${WEEKDAY_ARABIC_LABELS[day]}`}
                      value={cfg.open}
                      onChange={(e) =>
                        setSchedule({
                          ...schedule,
                          [day]: { ...cfg, open: e.target.value },
                        })
                      }
                      className="rounded-lg border border-inputline bg-white px-2 py-1 text-ink"
                    />
                    <span>إلى</span>
                    <input
                      type="time"
                      aria-label={`وقت الإغلاق يوم ${WEEKDAY_ARABIC_LABELS[day]}`}
                      value={cfg.close}
                      onChange={(e) =>
                        setSchedule({
                          ...schedule,
                          [day]: { ...cfg, close: e.target.value },
                        })
                      }
                      className="rounded-lg border border-inputline bg-white px-2 py-1 text-ink"
                    />
                  </div>
                ) : (
                  <span className="badge-neutral">إجازة أسبوعية</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Auto-reply Settings */}
      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
            <MessageSquare className="h-5 w-5 text-brand" />
            إعدادات الرد التلقائي
          </h2>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-cream/60 px-3.5 py-2 text-sm font-bold text-ink">
            <input
              type="checkbox"
              checked={aiEnabled}
              onChange={(e) => setAiEnabled(e.target.checked)}
              className="h-4 w-4 accent-brand"
            />
            تفعيل الرد الآلي
            <span
              className={`badge ${
                aiEnabled ? "badge-green" : "badge-neutral"
              }`}
            >
              {aiEnabled ? "مفعّل" : "متوقف"}
            </span>
          </label>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="set-tone">
              لهجة الرد
            </label>
            <select
              id="set-tone"
              value={aiTone}
              onChange={(e) =>
                setAiTone(
                  e.target.value as "egyptian_friendly" | "gulf_formal" | "msa"
                )
              }
              className="input"
            >
              <option value="egyptian_friendly">مصرية ودودة</option>
              <option value="gulf_formal">خليجية راقية</option>
              <option value="msa">العربية الفصحى</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="set-instructions">
              تعليمات إضافية للاستقبال الآلي (مثال: سياسة الإلغاء، طرق الدفع
              المتاحة)
            </label>
            <textarea
              id="set-instructions"
              rows={3}
              value={aiInstructions}
              onChange={(e) => setAiInstructions(e.target.value)}
              className="input"
            />
          </div>
        </div>
      </div>

      {/* WhatsApp Cloud API */}
      <div className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
          <Wallet className="h-5 w-5 text-brand" />
          الربط مع WhatsApp Cloud API (Meta)
        </h2>
        <p className="mt-1.5 text-xs text-muted">
          عند جاهزية حساب Meta Business، انسخ رابط الـ Webhook التالي وأضفه في
          لوحة مطوري Meta:
        </p>

        <div
          dir="ltr"
          className="mt-3 break-all rounded-xl bg-brand-chocolate px-4 py-2.5 text-left font-mono text-xs text-ondark"
        >
          {webhookBaseUrl}/api/webhooks/whatsapp
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="set-wa-phone">
              Phone Number ID
            </label>
            <input
              id="set-wa-phone"
              type="text"
              dir="ltr"
              value={waPhoneId}
              onChange={(e) => setWaPhoneId(e.target.value)}
              placeholder="123456789012345"
              className="input text-right"
            />
          </div>
          <div>
            <label className="label" htmlFor="set-wa-token">
              Permanent Access Token{" "}
              {hasWaToken && (
                <span className="font-bold text-brand-green">(محفوظ ✓)</span>
              )}
            </label>
            <input
              id="set-wa-token"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              value={waAccessToken}
              onChange={(e) => setWaAccessToken(e.target.value)}
              placeholder={
                hasWaToken ? "اتركه فارغاً للإبقاء على الحالي" : "EAAG..."
              }
              className="input text-right"
            />
          </div>
          <div>
            <label className="label" htmlFor="set-wa-verify">
              Webhook Verify Token
            </label>
            <input
              id="set-wa-verify"
              type="text"
              value={waVerifyToken}
              onChange={(e) => setWaVerifyToken(e.target.value)}
              className="input"
            />
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-sand px-4 py-3 text-xs text-muted">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
          <span>
            Access Token يُحفظ مشفراً على الخادم ولا يظهر مرة أخرى بعد الحفظ.
            اترك الحقل فارغاً للحفاظ على التوكن الحالي.
          </span>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          حفظ الإعدادات
        </button>
      </div>
    </form>
  );
}
