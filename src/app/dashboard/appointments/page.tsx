"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BellRing,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Phone,
  Search,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { formatArabicTime, formatShortDate } from "@/lib/format";
import { sourceLabel, statusBadge, statusLabel } from "@/lib/status";

interface Doctor {
  id: string;
  name: string;
  specialty: string;
}

interface Service {
  id: string;
  name: string;
  price: number;
  doctorId: string | null;
}

interface Appointment {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  source: string;
  notes: string | null;
  reminder24hSent: boolean;
  reminder3hSent: boolean;
  patient: { id: string; name: string; phone: string };
  doctor: { id: string; name: string };
  service: { id: string; name: string; price: number } | null;
}

interface SlotOption {
  startTime: string;
  label: string;
  arabicLabel: string;
}

const FILTER_TABS = [
  { key: "all", label: "الكل" },
  { key: "pending", label: "بانتظار التأكيد" },
  { key: "confirmed", label: "مؤكد" },
  { key: "completed", label: "مكتمل" },
  { key: "cancelled", label: "ملغي" },
  { key: "no_show", label: "لم يحضر" },
];

type Notice = { type: "success" | "error"; text: string } | null;

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadLists() {
      try {
        const [docRes, svcRes] = await Promise.all([
          fetch("/api/doctors"),
          fetch("/api/services"),
        ]);
        const docData = (await docRes.json()) as { doctors?: Doctor[] };
        const svcData = (await svcRes.json()) as { services?: Service[] };
        const docs = docData.doctors ?? [];
        setDoctors(docs);
        setServices(svcData.services ?? []);
        if (docs.length > 0) {
          setSelectedDoctorId((prev) => prev || docs[0].id);
        }
      } catch {
        // Lists are only needed for the booking form; ignore here
      }
    }
    void loadLists();
  }, []);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch(`/api/appointments?status=${statusFilter}`);
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as { appointments?: Appointment[] };
      setAppointments(data.appointments ?? []);
    } catch {
      setLoadError("تعذر تحميل المواعيد. حاول تحديث الصفحة.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  useEffect(() => {
    if (!showForm || !selectedDoctorId || !selectedDate) return;
    let cancelled = false;
    async function fetchSlots() {
      setSlotsLoading(true);
      try {
        const res = await fetch(
          `/api/appointments?slotsForDate=${selectedDate}&doctorId=${selectedDoctorId}`
        );
        const data = (await res.json()) as { slots?: SlotOption[] };
        if (cancelled) return;
        const list = data.slots ?? [];
        setSlots(list);
        setSelectedSlot(list[0]?.startTime ?? "");
      } catch {
        if (!cancelled) {
          setSlots([]);
          setSelectedSlot("");
        }
      } finally {
        if (!cancelled) setSlotsLoading(false);
      }
    }
    void fetchSlots();
    return () => {
      cancelled = true;
    };
  }, [showForm, selectedDoctorId, selectedDate]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return appointments;
    return appointments.filter((a) =>
      [a.patient.name, a.patient.phone, a.doctor.name, a.service?.name ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [appointments, search]);

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSlot) return;
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          patientPhone,
          doctorId: selectedDoctorId,
          serviceId: selectedServiceId || null,
          startTime: selectedSlot,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر إنشاء الموعد" });
        return;
      }
      setShowForm(false);
      setPatientName("");
      setPatientPhone("");
      setNotice({ type: "success", text: "تمت إضافة الموعد بنجاح" });
      await loadAppointments();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    setBusyId(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر تحديث حالة الموعد" });
      } else {
        setNotice({
          type: "success",
          text: `تم تحديث حالة الموعد إلى: ${statusLabel(status)}`,
        });
      }
      await loadAppointments();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setBusyId(null);
    }
  }

  async function deleteAppointment(id: string) {
    if (!window.confirm("هل أنت متأكد من حذف هذا الموعد نهائياً؟")) return;
    setBusyId(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/appointments/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setNotice({ type: "error", text: data.error || "تعذر حذف الموعد" });
      } else {
        setNotice({ type: "success", text: "تم حذف الموعد" });
      }
      await loadAppointments();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setBusyId(null);
    }
  }

  async function dispatchRemindersNow() {
    setNotice(null);
    try {
      const res = await fetch("/api/cron/reminders", { method: "POST" });
      const data = (await res.json()) as { sentCount?: number; error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر إرسال التذكيرات" });
        return;
      }
      setNotice({
        type: "success",
        text: `تم فحص وإرسال ${data.sentCount ?? 0} تذكير للمواعيد القادمة`,
      });
      await loadAppointments();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    }
  }

  function renderActions(appt: Appointment) {
    const isBusy = busyId === appt.id;
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {isBusy && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
        {appt.status === "pending" && (
          <button
            type="button"
            title="تأكيد الموعد"
            aria-label="تأكيد الموعد"
            disabled={isBusy}
            onClick={() => void updateStatus(appt.id, "confirmed")}
            className="icon-btn bg-brand-green/10 text-brand-green hover:bg-brand-green/20"
          >
            <Check className="h-4 w-4" />
          </button>
        )}
        {appt.status === "confirmed" && (
          <button
            type="button"
            title="إتمام الموعد"
            aria-label="إتمام الموعد"
            disabled={isBusy}
            onClick={() => void updateStatus(appt.id, "completed")}
            className="icon-btn bg-brand/10 text-brand hover:bg-brand/20"
          >
            <Check className="h-4 w-4" />
          </button>
        )}
        {appt.status === "confirmed" && (
          <button
            type="button"
            title="تسجيل عدم الحضور"
            aria-label="تسجيل عدم الحضور"
            disabled={isBusy}
            onClick={() => void updateStatus(appt.id, "no_show")}
            className="icon-btn bg-sand text-muted hover:bg-brand-coffee/10 hover:text-brand-coffee"
          >
            <UserX className="h-4 w-4" />
          </button>
        )}
        {appt.status !== "cancelled" && appt.status !== "completed" && (
          <button
            type="button"
            title="إلغاء الموعد"
            aria-label="إلغاء الموعد"
            disabled={isBusy}
            onClick={() => void updateStatus(appt.id, "cancelled")}
            className="icon-btn bg-sand text-brand hover:bg-brand-gold/25"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {appt.status === "cancelled" && (
          <button
            type="button"
            title="استعادة الموعد كمؤكد"
            aria-label="استعادة الموعد كمؤكد"
            disabled={isBusy}
            onClick={() => void updateStatus(appt.id, "confirmed")}
            className="icon-btn bg-brand-green/10 text-brand-green hover:bg-brand-green/20"
          >
            <UserCheck className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          title="حذف الموعد"
          aria-label="حذف الموعد"
          disabled={isBusy}
          onClick={() => void deleteAppointment(appt.id)}
          className="icon-btn bg-brand-coffee/10 text-brand-coffee hover:bg-brand-coffee/20"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="section-label">إدارة العيادة</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
            جدول المواعيد
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            كل الحجوزات القادمة من الموقع أو واتساب أو المسجلة يدوياً
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void dispatchRemindersNow()}
            className="btn-secondary"
          >
            <BellRing className="h-4 w-4 text-brand-gold" />
            إرسال التذكيرات الآن
          </button>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="btn-primary"
          >
            <CalendarPlus className="h-4 w-4" />
            حجز موعد جديد
          </button>
        </div>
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

      {showForm && (
        <form onSubmit={handleCreateBooking} className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink">
              إضافة موعد جديد
            </h2>
            <button
              type="button"
              aria-label="إغلاق النموذج"
              onClick={() => setShowForm(false)}
              className="icon-btn text-muted hover:bg-sand hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label" htmlFor="appt-name">
                اسم المريض
              </label>
              <input
                id="appt-name"
                type="text"
                required
                minLength={2}
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="أحمد محمد"
                className="input"
              />
            </div>

            <div>
              <label className="label" htmlFor="appt-phone">
                رقم الواتساب
              </label>
              <input
                id="appt-phone"
                type="tel"
                required
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                placeholder="201012345678"
                className="input"
              />
            </div>

            <div>
              <label className="label" htmlFor="appt-doctor">
                الطبيب
              </label>
              <select
                id="appt-doctor"
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="input"
              >
                {doctors.length === 0 && (
                  <option value="">لا يوجد أطباء مسجلون</option>
                )}
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="appt-service">
                الخدمة
              </label>
              <select
                id="appt-service"
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="input"
              >
                <option value="">كشف عام</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.price} ج.م)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="appt-date">
                التاريخ
              </label>
              <input
                id="appt-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="input"
              />
            </div>

            <div>
              <label className="label" htmlFor="appt-slot">
                الموعد المتاح
              </label>
              <select
                id="appt-slot"
                value={selectedSlot}
                onChange={(e) => setSelectedSlot(e.target.value)}
                required
                disabled={slotsLoading}
                className="input"
              >
                {slotsLoading ? (
                  <option value="">جارٍ تحميل المواعيد المتاحة...</option>
                ) : slots.length === 0 ? (
                  <option value="">لا توجد مواعيد متاحة في هذا اليوم</option>
                ) : (
                  slots.map((slot) => (
                    <option key={slot.startTime} value={slot.startTime}>
                      {slot.arabicLabel} ({slot.label})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="btn-secondary"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedSlot || !selectedDoctorId}
              className="btn-primary"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              تأكيد وحفظ الموعد
            </button>
          </div>
        </form>
      )}

      {/* Filters + search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === tab.key
                  ? "bg-brand text-cream shadow-sm"
                  : "border border-line bg-card text-muted hover:bg-sand hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المريض أو الطبيب..."
            aria-label="بحث في المواعيد"
            className="input pr-9"
          />
        </div>
      </div>

      {/* Table / cards */}
      {loading ? (
        <div className="card space-y-3 p-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-sand" />
          ))}
        </div>
      ) : loadError ? (
        <div className="card flex flex-col items-center gap-3 py-12 text-center">
          <AlertCircle className="h-8 w-8 text-brand" />
          <p className="text-sm font-semibold text-muted">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadAppointments()}
            className="btn-secondary"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 py-12 text-center">
          <Clock className="h-8 w-8 text-muted/60" />
          <p className="text-sm font-semibold text-muted">
            {search
              ? "لا توجد نتائج مطابقة لبحثك."
              : "لا توجد مواعيد في هذا التصنيف."}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-line bg-sand/60 text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3 font-bold">المريض</th>
                    <th className="px-4 py-3 font-bold">الطبيب والخدمة</th>
                    <th className="px-4 py-3 font-bold">التاريخ والوقت</th>
                    <th className="px-4 py-3 font-bold">المصدر</th>
                    <th className="px-4 py-3 font-bold">الحالة</th>
                    <th className="px-4 py-3 font-bold">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {filtered.map((appt) => (
                    <tr
                      key={appt.id}
                      className="transition-colors hover:bg-cream/70"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-ink">
                          {appt.patient.name}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                          <Phone className="h-3 w-3" />
                          {appt.patient.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-ink">
                          {appt.doctor.name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {appt.service?.name ?? "كشف عام"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-bold text-ink">
                          {formatShortDate(appt.startTime)}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {formatArabicTime(appt.startTime)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="badge-neutral">
                          {sourceLabel(appt.source)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={statusBadge(appt.status)}>
                          {statusLabel(appt.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {renderActions(appt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((appt) => (
              <div key={appt.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-extrabold text-ink">
                      {appt.patient.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                      <Phone className="h-3 w-3" />
                      {appt.patient.phone}
                    </p>
                  </div>
                  <span className={statusBadge(appt.status)}>
                    {statusLabel(appt.status)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-cream/70 p-3 text-xs">
                  <div>
                    <p className="text-muted">الطبيب</p>
                    <p className="mt-0.5 font-bold text-ink">
                      {appt.doctor.name}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">الخدمة</p>
                    <p className="mt-0.5 font-bold text-ink">
                      {appt.service?.name ?? "كشف عام"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">التاريخ والوقت</p>
                    <p className="mt-0.5 font-bold text-ink">
                      {formatShortDate(appt.startTime)} •{" "}
                      {formatArabicTime(appt.startTime)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">المصدر</p>
                    <p className="mt-0.5 font-bold text-ink">
                      {sourceLabel(appt.source)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 border-t border-line/70 pt-3">
                  {renderActions(appt)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
