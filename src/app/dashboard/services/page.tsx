"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Power,
  Stethoscope,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { isAdminRole } from "@/lib/roles";

interface Doctor {
  id: string;
  name: string;
  specialty: string;
  bio: string | null;
  active: boolean;
  _count?: { appointments: number; services: number };
}

interface Service {
  id: string;
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number;
  doctorId: string | null;
  active: boolean;
  doctor: { id: string; name: string } | null;
  _count?: { appointments: number };
}

type Notice = { type: "success" | "error"; text: string } | null;

export default function ServicesPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [canManage, setCanManage] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [docName, setDocName] = useState("");
  const [docSpecialty, setDocSpecialty] = useState("");
  const [docBio, setDocBio] = useState("");
  const [addingDoc, setAddingDoc] = useState(false);

  const [svcName, setSvcName] = useState("");
  const [svcPrice, setSvcPrice] = useState("400");
  const [svcDuration, setSvcDuration] = useState("30");
  const [svcDoctorId, setSvcDoctorId] = useState("");
  const [addingSvc, setAddingSvc] = useState(false);

  useEffect(() => {
    async function loadRole() {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) return;
        const data = (await res.json()) as { user?: { role?: string } };
        if (data.user?.role) setCanManage(isAdminRole(data.user.role));
      } catch {
        // Keep read-only mode if role fetch fails
      }
    }
    void loadRole();
  }, []);

  const loadAll = useCallback(async () => {
    setLoadError("");
    try {
      const [docRes, svcRes] = await Promise.all([
        fetch("/api/doctors"),
        fetch("/api/services"),
      ]);
      if (!docRes.ok || !svcRes.ok) throw new Error("failed");
      const docData = (await docRes.json()) as { doctors?: Doctor[] };
      const svcData = (await svcRes.json()) as { services?: Service[] };
      setDoctors(docData.doctors ?? []);
      setServices(svcData.services ?? []);
    } catch {
      setLoadError("تعذر تحميل الأطباء والخدمات. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function addDoctor(e: React.FormEvent) {
    e.preventDefault();
    if (!docName.trim() || !docSpecialty.trim()) return;
    setAddingDoc(true);
    setNotice(null);
    try {
      const res = await fetch("/api/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: docName,
          specialty: docSpecialty,
          bio: docBio || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر إضافة الطبيب" });
        return;
      }
      setDocName("");
      setDocSpecialty("");
      setDocBio("");
      setNotice({ type: "success", text: "تمت إضافة الطبيب بنجاح" });
      await loadAll();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setAddingDoc(false);
    }
  }

  async function toggleDoctor(doc: Doctor) {
    setBusyId(doc.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/doctors/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !doc.active }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر تحديث حالة الطبيب" });
      } else {
        setNotice({
          type: "success",
          text: doc.active
            ? `تم تعطيل ${doc.name} — لن يظهر للحجز`
            : `تم تفعيل ${doc.name}`,
        });
      }
      await loadAll();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setBusyId(null);
    }
  }

  async function removeDoctor(doc: Doctor) {
    if (
      !window.confirm(
        `هل أنت متأكد من حذف الطبيب "${doc.name}"؟ لا يمكن التراجع عن هذه العملية.`
      )
    )
      return;
    setBusyId(doc.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/doctors/${doc.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setNotice({ type: "error", text: data.error || "تعذر حذف الطبيب" });
      } else {
        setNotice({ type: "success", text: "تم حذف الطبيب بنجاح" });
      }
      await loadAll();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setBusyId(null);
    }
  }

  async function addService(e: React.FormEvent) {
    e.preventDefault();
    if (!svcName.trim()) return;
    setAddingSvc(true);
    setNotice(null);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: svcName,
          price: Number(svcPrice) || 0,
          durationMinutes: Number(svcDuration) || 30,
          doctorId: svcDoctorId || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر إضافة الخدمة" });
        return;
      }
      setSvcName("");
      setSvcPrice("400");
      setSvcDuration("30");
      setSvcDoctorId("");
      setNotice({ type: "success", text: "تمت إضافة الخدمة بنجاح" });
      await loadAll();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setAddingSvc(false);
    }
  }

  async function toggleService(svc: Service) {
    setBusyId(svc.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/services/${svc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !svc.active }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({
          type: "error",
          text: data.error || "تعذر تحديث حالة الخدمة",
        });
      } else {
        setNotice({
          type: "success",
          text: svc.active
            ? `تم تعطيل خدمة ${svc.name}`
            : `تم تفعيل خدمة ${svc.name}`,
        });
      }
      await loadAll();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setBusyId(null);
    }
  }

  async function removeService(svc: Service) {
    if (
      !window.confirm(
        `هل أنت متأكد من حذف الخدمة "${svc.name}"؟ لا يمكن التراجع عن هذه العملية.`
      )
    )
      return;
    setBusyId(svc.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/services/${svc.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setNotice({ type: "error", text: data.error || "تعذر حذف الخدمة" });
      } else {
        setNotice({ type: "success", text: "تم حذف الخدمة بنجاح" });
      }
      await loadAll();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="card space-y-3 p-5">
            <div className="h-6 w-32 animate-pulse rounded-lg bg-sand" />
            {Array.from({ length: 4 }).map((__, j) => (
              <div key={j} className="h-14 animate-pulse rounded-xl bg-sand" />
            ))}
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
          onClick={() => void loadAll()}
          className="btn-secondary"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="section-label">إدارة العيادة</p>
        <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
          الأطباء والخدمات والأسعار
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          البيانات المسجلة هنا هي التي يعتمد عليها الرد الآلي في إجابة المرضى
        </p>
      </div>

      {!canManage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-line bg-sand px-4 py-3 text-sm font-semibold text-muted">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          <span>
            عرض فقط — إضافة أو تعديل الأطباء والخدمات متاح لمديري العيادة فقط.
          </span>
        </div>
      )}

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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Doctors Section */}
        <div className="card p-5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
            <UserPlus className="h-5 w-5 text-brand" />
            الأطباء
            <span className="badge-neutral mr-1">
              {doctors.length.toLocaleString("ar-EG")}
            </span>
          </h2>

          {canManage && (
            <form onSubmit={addDoctor} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="doc-name">
                    اسم الطبيب
                  </label>
                  <input
                    id="doc-name"
                    type="text"
                    required
                    minLength={2}
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="د. أحمد سامي"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="doc-specialty">
                    التخصص
                  </label>
                  <input
                    id="doc-specialty"
                    type="text"
                    required
                    minLength={2}
                    value={docSpecialty}
                    onChange={(e) => setDocSpecialty(e.target.value)}
                    placeholder="جلدية وتجميل"
                    className="input"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <input
                  type="text"
                  aria-label="نبذة مختصرة (اختياري)"
                  value={docBio}
                  onChange={(e) => setDocBio(e.target.value)}
                  placeholder="نبذة مختصرة عن الطبيب (اختياري)"
                  className="input flex-1"
                />
                <button
                  type="submit"
                  disabled={addingDoc}
                  className="btn-primary shrink-0"
                >
                  {addingDoc ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  إضافة
                </button>
              </div>
            </form>
          )}

          {doctors.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">
              لا يوجد أطباء مسجلون بعد.
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {doctors.map((doc) => {
                const isBusy = busyId === doc.id;
                return (
                  <li
                    key={doc.id}
                    className={`flex items-start justify-between gap-3 rounded-xl border border-line px-4 py-3 ${
                      doc.active ? "bg-cream/60" : "bg-sand/60 opacity-80"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-extrabold text-ink">{doc.name}</p>
                        {!doc.active && (
                          <span className="badge-neutral">معطّل</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-brand">
                        {doc.specialty}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {doc._count?.appointments ?? 0} موعد •{" "}
                        {doc._count?.services ?? 0} خدمة
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        {isBusy && (
                          <Loader2 className="h-4 w-4 animate-spin text-muted" />
                        )}
                        <button
                          type="button"
                          title={doc.active ? "تعطيل الطبيب" : "تفعيل الطبيب"}
                          aria-label={
                            doc.active ? "تعطيل الطبيب" : "تفعيل الطبيب"
                          }
                          disabled={isBusy}
                          onClick={() => void toggleDoctor(doc)}
                          className={`icon-btn ${
                            doc.active
                              ? "bg-sand text-muted hover:bg-brand-gold/25 hover:text-brand-coffee"
                              : "bg-brand-green/10 text-brand-green hover:bg-brand-green/20"
                          }`}
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="حذف الطبيب"
                          aria-label="حذف الطبيب"
                          disabled={isBusy}
                          onClick={() => void removeDoctor(doc)}
                          className="icon-btn bg-brand-coffee/10 text-brand-coffee hover:bg-brand-coffee/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Services Section */}
        <div className="card p-5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
            <Stethoscope className="h-5 w-5 text-brand" />
            الخدمات والأسعار
            <span className="badge-neutral mr-1">
              {services.length.toLocaleString("ar-EG")}
            </span>
          </h2>

          {canManage && (
            <form onSubmit={addService} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="svc-name">
                    اسم الخدمة
                  </label>
                  <input
                    id="svc-name"
                    type="text"
                    required
                    minLength={2}
                    value={svcName}
                    onChange={(e) => setSvcName(e.target.value)}
                    placeholder="مثال: كشف جلدية"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="svc-doctor">
                    الطبيب المختص
                  </label>
                  <select
                    id="svc-doctor"
                    value={svcDoctorId}
                    onChange={(e) => setSvcDoctorId(e.target.value)}
                    className="input"
                  >
                    <option value="">كل الأطباء</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label" htmlFor="svc-price">
                    السعر (ج.م)
                  </label>
                  <input
                    id="svc-price"
                    type="number"
                    min={0}
                    required
                    value={svcPrice}
                    onChange={(e) => setSvcPrice(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="svc-duration">
                    المدة (دقيقة)
                  </label>
                  <input
                    id="svc-duration"
                    type="number"
                    min={10}
                    max={180}
                    required
                    value={svcDuration}
                    onChange={(e) => setSvcDuration(e.target.value)}
                    className="input"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={addingSvc}
                    className="btn-primary w-full"
                  >
                    {addingSvc ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    إضافة خدمة
                  </button>
                </div>
              </div>
            </form>
          )}

          {services.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">
              لا توجد خدمات مسجلة بعد.
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {services.map((svc) => {
                const isBusy = busyId === svc.id;
                return (
                  <li
                    key={svc.id}
                    className={`flex items-start justify-between gap-3 rounded-xl border border-line px-4 py-3 ${
                      svc.active ? "bg-cream/60" : "bg-sand/60 opacity-80"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-extrabold text-ink">{svc.name}</p>
                        <span className="badge-brown">
                          {svc.price.toLocaleString("ar-EG")} ج.م
                        </span>
                        {!svc.active && (
                          <span className="badge-neutral">معطّلة</span>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {svc.durationMinutes} دقيقة
                        </span>
                        {svc.doctor && <span>{svc.doctor.name}</span>}
                        <span>{svc._count?.appointments ?? 0} حجز</span>
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        {isBusy && (
                          <Loader2 className="h-4 w-4 animate-spin text-muted" />
                        )}
                        <button
                          type="button"
                          title={svc.active ? "تعطيل الخدمة" : "تفعيل الخدمة"}
                          aria-label={
                            svc.active ? "تعطيل الخدمة" : "تفعيل الخدمة"
                          }
                          disabled={isBusy}
                          onClick={() => void toggleService(svc)}
                          className={`icon-btn ${
                            svc.active
                              ? "bg-sand text-muted hover:bg-brand-gold/25 hover:text-brand-coffee"
                              : "bg-brand-green/10 text-brand-green hover:bg-brand-green/20"
                          }`}
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="حذف الخدمة"
                          aria-label="حذف الخدمة"
                          disabled={isBusy}
                          onClick={() => void removeService(svc)}
                          className="icon-btn bg-brand-coffee/10 text-brand-coffee hover:bg-brand-coffee/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
