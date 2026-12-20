"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { formatShortDate } from "@/lib/format";
import { statusBadge, statusLabel } from "@/lib/status";

interface Patient {
  id: string;
  name: string;
  phone: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { appointments: number; conversations: number };
  latestAppointment: { startTime: string; status: string } | null;
}

type Notice = { type: "success" | "error"; text: string } | null;

interface PatientForm {
  name: string;
  phone: string;
  notes: string;
}

const EMPTY_FORM: PatientForm = { name: "", phone: "", notes: "" };

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<PatientForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<PatientForm>(EMPTY_FORM);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadPatients = useCallback(async (query: string) => {
    setLoadError("");
    try {
      const res = await fetch(
        `/api/patients${query ? `?q=${encodeURIComponent(query)}` : ""}`
      );
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as { patients?: Patient[] };
      setPatients(data.patients ?? []);
    } catch {
      setLoadError("تعذر تحميل قائمة المرضى. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPatients(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search, loadPatients]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر إضافة المريض" });
        return;
      }
      setAddForm(EMPTY_FORM);
      setShowAddForm(false);
      setNotice({ type: "success", text: "تمت إضافة المريض بنجاح" });
      await loadPatients(search.trim());
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(patient: Patient) {
    setEditingId(patient.id);
    setEditForm({
      name: patient.name,
      phone: patient.phone,
      notes: patient.notes ?? "",
    });
    setNotice(null);
  }

  async function handleSaveEdit(id: string) {
    setSavingEdit(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/patients/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر تحديث بيانات المريض" });
        return;
      }
      setEditingId(null);
      setNotice({ type: "success", text: "تم تحديث بيانات المريض" });
      await loadPatients(search.trim());
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(patient: Patient) {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف المريض "${patient.name}"؟ سيتم حذف جميع مواعده ومحادثاته المرتبطة ولا يمكن التراجع عن هذه العملية.`
    );
    if (!confirmed) return;
    setDeletingId(patient.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/patients/${patient.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setNotice({ type: "error", text: data.error || "تعذر حذف المريض" });
      } else {
        setNotice({ type: "success", text: "تم حذف المريض بنجاح" });
      }
      await loadPatients(search.trim());
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setDeletingId(null);
    }
  }

  function renderEditFields() {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">الاسم</label>
          <input
            type="text"
            required
            minLength={2}
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            className="input"
          />
        </div>
        <div>
          <label className="label">رقم الهاتف</label>
          <input
            type="tel"
            required
            minLength={6}
            dir="ltr"
            value={editForm.phone}
            onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
            className="input text-right"
          />
        </div>
        <div>
          <label className="label">ملاحظات</label>
          <input
            type="text"
            value={editForm.notes}
            onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
            placeholder="اختياري"
            className="input"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="section-label">إدارة العيادة</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
            سجل المرضى
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            بحث وتعديل وإضافة ملفات المرضى المسجلين في العيادة
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAddForm(!showAddForm);
            setEditingId(null);
          }}
          className="btn-primary"
        >
          <UserPlus className="h-4 w-4" />
          إضافة مريض جديد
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

      {showAddForm && (
        <form onSubmit={handleAdd} className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink">
              إضافة مريض جديد
            </h2>
            <button
              type="button"
              aria-label="إغلاق النموذج"
              onClick={() => setShowAddForm(false)}
              className="icon-btn text-muted hover:bg-sand hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="new-patient-name">
                اسم المريض
              </label>
              <input
                id="new-patient-name"
                type="text"
                required
                minLength={2}
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                placeholder="مثال: أحمد محمد"
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="new-patient-phone">
                رقم الهاتف / واتساب
              </label>
              <input
                id="new-patient-phone"
                type="tel"
                required
                minLength={6}
                dir="ltr"
                value={addForm.phone}
                onChange={(e) =>
                  setAddForm({ ...addForm, phone: e.target.value })
                }
                placeholder="201012345678"
                className="input text-right"
              />
            </div>
            <div>
              <label className="label" htmlFor="new-patient-notes">
                ملاحظات
              </label>
              <input
                id="new-patient-notes"
                type="text"
                value={addForm.notes}
                onChange={(e) =>
                  setAddForm({ ...addForm, notes: e.target.value })
                }
                placeholder="اختياري — حساسية، تنبيهات..."
                className="input"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="btn-secondary"
            >
              إلغاء
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              حفظ المريض
            </button>
          </div>
        </form>
      )}

      <div className="relative w-full sm:max-w-sm">
        <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بالاسم أو رقم الهاتف..."
          aria-label="بحث عن مريض"
          className="input pr-9"
        />
      </div>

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
            onClick={() => void loadPatients(search.trim())}
            className="btn-secondary"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : patients.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 py-12 text-center">
          <Users className="h-8 w-8 text-muted/60" />
          <p className="text-sm font-semibold text-muted">
            {search
              ? "لا يوجد مرضى مطابقون لبحثك."
              : "لا يوجد مرضى مسجلون بعد. أضف أول مريض من الزر أعلاه."}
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
                    <th className="px-4 py-3 font-bold">رقم الهاتف</th>
                    <th className="px-4 py-3 font-bold">المواعيد</th>
                    <th className="px-4 py-3 font-bold">المحادثات</th>
                    <th className="px-4 py-3 font-bold">آخر موعد</th>
                    <th className="px-4 py-3 font-bold">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {patients.map((patient) =>
                    editingId === patient.id ? (
                      <tr key={patient.id} className="bg-cream/60">
                        <td colSpan={6} className="px-4 py-4">
                          {renderEditFields()}
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="btn-secondary !py-2 text-xs"
                            >
                              إلغاء
                            </button>
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => void handleSaveEdit(patient.id)}
                              className="btn-primary !py-2 text-xs"
                            >
                              {savingEdit && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              حفظ التعديلات
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr
                        key={patient.id}
                        className="transition-colors hover:bg-cream/70"
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-ink">{patient.name}</p>
                          {patient.notes && (
                            <p className="mt-0.5 max-w-[220px] truncate text-xs text-muted">
                              {patient.notes}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            dir="ltr"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink"
                          >
                            <Phone className="h-3 w-3 text-muted" />
                            {patient.phone}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="badge-brown">
                            {patient._count.appointments.toLocaleString("ar-EG")}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="badge-neutral">
                            {patient._count.conversations.toLocaleString("ar-EG")}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {patient.latestAppointment ? (
                            <div className="flex flex-col items-start gap-1">
                              <span className="text-xs font-bold text-ink">
                                {formatShortDate(
                                  patient.latestAppointment.startTime
                                )}
                              </span>
                              <span
                                className={statusBadge(
                                  patient.latestAppointment.status
                                )}
                              >
                                {statusLabel(
                                  patient.latestAppointment.status
                                )}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              title="تعديل"
                              aria-label="تعديل بيانات المريض"
                              onClick={() => startEdit(patient)}
                              className="icon-btn bg-sand text-brand hover:bg-brand/15"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="حذف"
                              aria-label="حذف المريض"
                              disabled={deletingId === patient.id}
                              onClick={() => void handleDelete(patient)}
                              className="icon-btn bg-brand-coffee/10 text-brand-coffee hover:bg-brand-coffee/20"
                            >
                              {deletingId === patient.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 lg:hidden">
            {patients.map((patient) =>
              editingId === patient.id ? (
                <div key={patient.id} className="card p-4">
                  <p className="mb-3 text-sm font-extrabold text-ink">
                    تعديل بيانات: {patient.name}
                  </p>
                  {renderEditFields()}
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="btn-secondary !py-2 text-xs"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => void handleSaveEdit(patient.id)}
                      className="btn-primary !py-2 text-xs"
                    >
                      {savingEdit && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      حفظ التعديلات
                    </button>
                  </div>
                </div>
              ) : (
                <div key={patient.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-extrabold text-ink">{patient.name}</p>
                      <p
                        dir="ltr"
                        className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-muted"
                      >
                        <Phone className="h-3 w-3" />
                        {patient.phone}
                      </p>
                      {patient.notes && (
                        <p className="mt-1 text-xs text-muted">
                          {patient.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        title="تعديل"
                        aria-label="تعديل بيانات المريض"
                        onClick={() => startEdit(patient)}
                        className="icon-btn bg-sand text-brand hover:bg-brand/15"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="حذف"
                        aria-label="حذف المريض"
                        disabled={deletingId === patient.id}
                        onClick={() => void handleDelete(patient)}
                        className="icon-btn bg-brand-coffee/10 text-brand-coffee hover:bg-brand-coffee/20"
                      >
                        {deletingId === patient.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
                    <span className="badge-brown">
                      {patient._count.appointments.toLocaleString("ar-EG")} موعد
                    </span>
                    <span className="badge-neutral">
                      {patient._count.conversations.toLocaleString("ar-EG")}{" "}
                      محادثة
                    </span>
                    {patient.latestAppointment && (
                      <span className="text-xs font-semibold text-muted">
                        آخر موعد:{" "}
                        {formatShortDate(patient.latestAppointment.startTime)}
                      </span>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}
