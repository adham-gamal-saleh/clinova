"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { formatMoney } from "@/lib/format";

type Doctor = { id: string; name: string; specialty: string; bio: string | null };
type Service = {
  id: string;
  doctorId: string | null;
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number;
};
type Clinic = {
  id: string;
  name: string;
  slug: string;
  specialty: string;
  phone: string | null;
  address: string | null;
  city: string;
  currency: string;
  doctors: Doctor[];
  services: Service[];
};
type Slot = {
  startTime: string;
  endTime: string;
  label: string;
  arabicLabel: string;
};

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default function PublicBookingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [slug, setSlug] = useState("");
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [loadingClinic, setLoadingClinic] = useState(true);
  const [clinicError, setClinicError] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState(() => localDateString(new Date()));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [confirmed, setConfirmed] = useState<{
    startTime: string;
    doctorName: string;
    serviceName: string;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    params.then(({ slug: value }) => {
      if (alive) setSlug(value);
    });
    return () => {
      alive = false;
    };
  }, [params]);

  useEffect(() => {
    if (!slug) return;
    let alive = true;
    setLoadingClinic(true);
    fetch(`/api/public/clinics/${encodeURIComponent(slug)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "تعذر تحميل بيانات العيادة");
        return data as { clinic: Clinic };
      })
      .then(({ clinic: value }) => {
        if (!alive) return;
        setClinic(value);
        setDoctorId(value.doctors[0]?.id ?? "");
        const firstService = value.services.find(
          (service) =>
            !service.doctorId || service.doctorId === value.doctors[0]?.id
        );
        setServiceId(firstService?.id ?? "");
      })
      .catch((error: Error) => {
        if (alive) setClinicError(error.message);
      })
      .finally(() => {
        if (alive) setLoadingClinic(false);
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  const availableServices = useMemo(
    () =>
      clinic?.services.filter(
        (service) => !service.doctorId || service.doctorId === doctorId
      ) ?? [],
    [clinic, doctorId]
  );

  useEffect(() => {
    if (!clinic || !doctorId || !date) {
      setSlots([]);
      setSelectedSlot("");
      return;
    }
    let alive = true;
    setLoadingSlots(true);
    setSelectedSlot("");
    const query = new URLSearchParams({ date, doctorId });
    if (serviceId) query.set("serviceId", serviceId);
    fetch(
      `/api/public/clinics/${encodeURIComponent(clinic.slug)}?${query.toString()}`
    )
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "تعذر تحميل المواعيد");
        return data as { slots: Slot[] };
      })
      .then((data) => {
        if (alive) setSlots(data.slots ?? []);
      })
      .catch(() => {
        if (alive) setSlots([]);
      })
      .finally(() => {
        if (alive) setLoadingSlots(false);
      });
    return () => {
      alive = false;
    };
  }, [clinic, doctorId, serviceId, date]);

  const selectedDoctor = clinic?.doctors.find(
    (doctor) => doctor.id === doctorId
  );
  const selectedService = availableServices.find(
    (service) => service.id === serviceId
  );
  const selectedSlotData = slots.find((slot) => slot.startTime === selectedSlot);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!clinic || !selectedSlot || !doctorId) return;
      setSubmitting(true);
      setBookingError("");
      try {
        const response = await fetch(
          `/api/public/clinics/${encodeURIComponent(clinic.slug)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              patientName,
              patientPhone,
              doctorId,
              serviceId: serviceId || null,
              startTime: selectedSlot,
            }),
          }
        );
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "تعذر إتمام الحجز");
        setConfirmed({
          startTime: data.appointment.startTime,
          doctorName: data.appointment.doctor.name,
          serviceName: data.appointment.service?.name ?? "كشف طبي",
        });
      } catch (error) {
        setBookingError(
          error instanceof Error ? error.message : "حدث خطأ غير متوقع"
        );
      } finally {
        setSubmitting(false);
      }
    },
    [clinic, selectedSlot, doctorId, patientName, patientPhone, serviceId]
  );

  if (loadingClinic) {
    return (
      <main className="min-h-screen bg-cream px-4 py-12">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="h-44 animate-pulse rounded-[2rem] bg-sand" />
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="card h-[460px] animate-pulse bg-card" />
            <div className="card h-[320px] animate-pulse bg-card" />
          </div>
        </div>
      </main>
    );
  }

  if (!clinic || clinicError) {
    return (
      <main
        dir="rtl"
        className="grid min-h-screen place-items-center bg-cream px-4"
      >
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-sand text-brand">
            <Stethoscope />
          </div>
          <h1 className="mt-5 text-xl font-black text-ink">
            العيادة غير متاحة
          </h1>
          <p className="mt-2 text-sm text-muted">
            {clinicError || "تأكد من صحة رابط الحجز وحاول مرة أخرى"}
          </p>
          <Link href="/" className="btn-primary mt-6">
            العودة إلى الرئيسية
          </Link>
        </div>
      </main>
    );
  }

  if (confirmed) {
    return (
      <main
        dir="rtl"
        className="grid min-h-screen place-items-center bg-cream px-4 py-10"
      >
        <section className="card w-full max-w-lg rounded-[2rem] p-8 text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-brand-green/10 text-brand-green">
            <CheckCircle2 size={42} />
          </div>
          <p className="mt-6 text-sm font-bold text-brand-green">
            تم استلام الحجز
          </p>
          <h1 className="mt-2 text-2xl font-black text-ink">
            شكراً لثقتك في {clinic.name}
          </h1>
          <p className="mt-3 text-sm leading-7 text-muted">
            تم تسجيل موعدك بنجاح. احتفظ بتفاصيل الحجز التالية.
          </p>
          <div className="mt-7 space-y-3 rounded-2xl border border-line bg-sand/60 p-5 text-right">
            <p className="font-extrabold text-ink">
              {formatDate(localDateString(new Date(confirmed.startTime)))}
            </p>
            <p className="text-sm text-muted">
              الساعة:{" "}
              {new Date(confirmed.startTime).toLocaleTimeString("ar-EG", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </p>
            <p className="text-sm text-muted">الطبيب: {confirmed.doctorName}</p>
            <p className="text-sm text-muted">الخدمة: {confirmed.serviceName}</p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="btn-dark mt-6 w-full !py-3.5"
          >
            العودة إلى صفحة الحجز
          </button>
        </section>
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-cream px-4 py-8 text-ink sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-5 rounded-[2rem] bg-brand-chocolate p-7 text-ondark shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-ondark">
              <span className="h-2 w-2 rounded-full bg-brand-gold" />
              الحجز الإلكتروني
            </div>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              {clinic.name}
            </h1>
            <p className="mt-2 text-sm text-ondark/75">{clinic.specialty}</p>
            <div className="mt-5 flex flex-wrap gap-4 text-xs text-ondark/80">
              {clinic.address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} />
                  {clinic.address}، {clinic.city}
                </span>
              )}
              {clinic.phone && (
                <span className="inline-flex items-center gap-1.5" dir="ltr">
                  <Phone size={14} />
                  {clinic.phone}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-[1.5rem] border border-white/15 bg-white/10 text-ondark sm:flex">
              <Stethoscope size={38} />
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <form onSubmit={handleSubmit} className="card space-y-6 p-5 sm:p-8">
            <div>
              <p className="section-label">خطوة 1</p>
              <h2 className="mt-1 text-xl font-black text-ink">
                اختار تفاصيل الكشف
              </h2>
              <p className="mt-1 text-sm text-muted">
                حدد الطبيب والخدمة المناسبة ليك
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label">الطبيب</span>
                <select
                  required
                  value={doctorId}
                  onChange={(event) => {
                    setDoctorId(event.target.value);
                    const first = clinic.services.find(
                      (service) =>
                        !service.doctorId ||
                        service.doctorId === event.target.value
                    );
                    setServiceId(first?.id ?? "");
                  }}
                  className="input"
                >
                  <option value="">اختار الطبيب</option>
                  {clinic.doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.name} – {doctor.specialty}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label">الخدمة</span>
                <select
                  value={serviceId}
                  onChange={(event) => setServiceId(event.target.value)}
                  className="input"
                >
                  <option value="">كشف عام</option>
                  {availableServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} – {service.price} {clinic.currency}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="border-t border-line pt-6">
              <p className="section-label">خطوة 2</p>
              <h2 className="mt-1 text-xl font-black text-ink">
                اختار اليوم والساعة
              </h2>
              <label className="mt-4 block max-w-xs">
                <span className="label">تاريخ الحجز</span>
                <input
                  type="date"
                  required
                  min={localDateString(new Date())}
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="input"
                />
              </label>
              <div className="mt-5 flex items-center gap-2 text-sm font-bold text-ink">
                <CalendarDays size={17} className="text-brand" />
                المواعيد المتاحة يوم {formatDate(date)}
              </div>
              {loadingSlots ? (
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-11 animate-pulse rounded-xl bg-sand"
                    />
                  ))}
                </div>
              ) : slots.length ? (
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((slot) => (
                    <button
                      key={slot.startTime}
                      type="button"
                      onClick={() => setSelectedSlot(slot.startTime)}
                      className={`rounded-xl border px-3 py-3 text-sm font-bold transition ${
                        selectedSlot === slot.startTime
                          ? "border-brand bg-brand text-cream shadow-soft"
                          : "border-line bg-cream text-ink hover:border-brand/50 hover:bg-sand"
                      }`}
                    >
                      {slot.arabicLabel}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-line bg-cream/60 px-4 py-5 text-center text-sm text-muted">
                  {doctorId
                    ? "لا توجد مواعيد متاحة في هذا اليوم، جرب تاريخاً آخر"
                    : "اختار الطبيب أولاً لعرض المواعيد"}
                </div>
              )}
            </div>

            <div className="border-t border-line pt-6">
              <p className="section-label">خطوة 3</p>
              <h2 className="mt-1 text-xl font-black text-ink">
                بيانات التواصل
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="label">الاسم بالكامل</span>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={patientName}
                    onChange={(event) => setPatientName(event.target.value)}
                    placeholder="اكتب اسمك"
                    className="input"
                  />
                </label>
                <label className="block">
                  <span className="label">رقم الهاتف</span>
                  <input
                    required
                    type="tel"
                    dir="ltr"
                    minLength={8}
                    maxLength={25}
                    value={patientPhone}
                    onChange={(event) => setPatientPhone(event.target.value)}
                    placeholder="01xxxxxxxxx"
                    className="input text-right"
                  />
                </label>
              </div>
            </div>

            {bookingError && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-brand-coffee/25 bg-sand px-4 py-3 text-sm font-semibold text-brand-chocolate"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {bookingError}
              </p>
            )}
            <button
              type="submit"
              disabled={
                !selectedSlot ||
                !patientName.trim() ||
                !patientPhone.trim() ||
                submitting
              }
              className="btn-primary w-full !py-4"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "جارٍ تأكيد الحجز..." : "تأكيد الحجز"}
            </button>
            <p className="text-center text-xs text-muted">
              لن تحتاج إلى إنشاء حساب لإتمام الحجز
            </p>
          </form>

          <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-6">
            <h3 className="text-lg font-black text-ink">ملخص الحجز</h3>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-sand p-2.5 text-brand">
                  <Stethoscope size={18} />
                </span>
                <div>
                  <p className="text-xs text-muted">الطبيب</p>
                  <p className="mt-1 font-bold text-ink">
                    {selectedDoctor?.name || "لم يتم الاختيار"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-sand p-2.5 text-brand">
                  <CalendarDays size={18} />
                </span>
                <div>
                  <p className="text-xs text-muted">التاريخ</p>
                  <p className="mt-1 font-bold text-ink">{formatDate(date)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-sand p-2.5 text-brand">
                  <Clock3 size={18} />
                </span>
                <div>
                  <p className="text-xs text-muted">الساعة</p>
                  <p className="mt-1 font-bold text-ink">
                    {selectedSlotData?.arabicLabel || "لم يتم الاختيار"}
                  </p>
                </div>
              </div>
            </div>
            <div className="border-t border-line pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">الخدمة</span>
                <span className="font-bold text-ink">
                  {selectedService?.name || "كشف عام"}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-sm text-muted">السعر</span>
                <span className="text-xl font-black text-brand">
                  {selectedService
                    ? formatMoney(selectedService.price, clinic.currency)
                    : "يحدد بالعيادة"}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-brand-green/10 p-4 text-xs leading-6 text-brand-green">
              <ShieldCheck className="mt-1 h-4 w-4 shrink-0" />
              بياناتك تُستخدم لتسجيل الحجز والتواصل معك بخصوص موعدك فقط.
            </div>
          </aside>
        </div>

        <footer className="flex flex-col items-center gap-2 py-8 text-center text-xs text-muted">
          <BrandLogo size="sm" />
          <span>نظام الحجز الإلكتروني بواسطة CLINOVA</span>
        </footer>
      </div>
    </main>
  );
}
