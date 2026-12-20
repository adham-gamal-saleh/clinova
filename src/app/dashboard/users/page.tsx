"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  UserCog,
  X,
} from "lucide-react";
import {
  ASSIGNABLE_ROLES,
  ROLE_LABELS,
  isAssignableRole,
  roleLabel,
  type AssignableRole,
} from "@/lib/roles";

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

type Notice = { type: "success" | "error"; text: string } | null;

const ROLE_BADGE: Record<string, string> = {
  owner: "badge-dark",
  admin: "badge-brown",
  doctor: "badge-green",
  receptionist: "badge-neutral",
};

const ROLE_HINTS: Record<string, string> = {
  owner: "صلاحيات كاملة على العيادة بما فيها إدارة المالكين والمستخدمين والإعدادات",
  admin: "إدارة المواعيد والمرضى والأطباء والخدمات والتقارير والمستخدمين والإعدادات",
  doctor: "متابعة المواعيد والتقارير والرسائل وتجربة الرد الآلي",
  receptionist: "إدارة المواعيد والمرضى والرسائل وتجربة الرد الآلي",
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AssignableRole>("receptionist");
  const [submitting, setSubmitting] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoadError("");
    try {
      const res = await fetch("/api/users");
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as {
        users?: UserItem[];
        currentUserId?: string;
      };
      setUsers(data.users ?? []);
      setCurrentUserId(data.currentUserId ?? "");
    } catch {
      setLoadError("تعذر تحميل قائمة المستخدمين. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر إضافة المستخدم" });
        return;
      }
      setName("");
      setEmail("");
      setPassword("");
      setRole("receptionist");
      setShowForm(false);
      setNotice({ type: "success", text: "تمت إضافة المستخدم بنجاح" });
      await loadUsers();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(user: UserItem, newRole: string) {
    if (!isAssignableRole(newRole)) return;
    setBusyId(user.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "error", text: data.error || "تعذر تحديث الدور" });
      } else {
        setNotice({
          type: "success",
          text: `تم تحديث دور ${user.name} إلى ${roleLabel(newRole)}`,
        });
      }
      await loadUsers();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(user: UserItem) {
    if (
      !window.confirm(`هل أنت متأكد من حذف حساب "${user.name}"؟ لا يمكن التراجع.`)
    )
      return;
    setBusyId(user.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setNotice({ type: "error", text: data.error || "تعذر حذف المستخدم" });
      } else {
        setNotice({ type: "success", text: "تم حذف المستخدم بنجاح" });
      }
      await loadUsers();
    } catch {
      setNotice({ type: "error", text: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="section-label">إدارة العيادة</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
            المستخدمون والصلاحيات
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            إدارة حسابات فريق العيادة وتحديد صلاحيات كل مستخدم
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          إضافة مستخدم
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

      {showForm && (
        <form onSubmit={handleAdd} className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink">
              حساب مستخدم جديد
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label" htmlFor="user-name">
                الاسم الكامل
              </label>
              <input
                id="user-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: منى حسن"
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="user-email">
                البريد الإلكتروني
              </label>
              <input
                id="user-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@clinic.com"
                className="input text-right"
              />
            </div>
            <div>
              <label className="label" htmlFor="user-password">
                كلمة المرور
              </label>
              <input
                id="user-password"
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 أحرف على الأقل"
                className="input text-right"
              />
            </div>
            <div>
              <label className="label" htmlFor="user-role">
                الدور
              </label>
              <select
                id="user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as AssignableRole)}
                className="input"
              >
                {ASSIGNABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">{ROLE_HINTS[role]}</p>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="btn-secondary"
            >
              إلغاء
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              حفظ المستخدم
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="card space-y-3 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-sand" />
          ))}
        </div>
      ) : loadError ? (
        <div className="card flex flex-col items-center gap-3 py-12 text-center">
          <AlertCircle className="h-8 w-8 text-brand" />
          <p className="text-sm font-semibold text-muted">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="btn-secondary"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((user) => {
            const isSelf = user.id === currentUserId;
            const isBusy = busyId === user.id;
            return (
              <div
                key={user.id}
                className="card flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-sm font-extrabold text-brand">
                    {user.name.trim().slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-ink">
                      {user.name}
                      {isSelf && (
                        <span className="badge-gold">أنت</span>
                      )}
                    </p>
                    <p dir="ltr" className="truncate text-right text-xs text-muted">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className={ROLE_BADGE[user.role] ?? "badge-neutral"}>
                    {roleLabel(user.role)}
                  </span>

                  {isSelf ? (
                    <span className="text-xs text-muted">
                      لا يمكن تغيير دورك الحالي
                    </span>
                  ) : (
                    <select
                      aria-label={`تغيير دور ${user.name}`}
                      value={user.role}
                      disabled={isBusy}
                      onChange={(e) => void handleRoleChange(user, e.target.value)}
                      className="input !w-auto !py-1.5 text-xs"
                    >
                      {ASSIGNABLE_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  )}

                  {isBusy && (
                    <Loader2 className="h-4 w-4 animate-spin text-muted" />
                  )}

                  {!isSelf && (
                    <button
                      type="button"
                      title="حذف المستخدم"
                      aria-label={`حذف ${user.name}`}
                      disabled={isBusy}
                      onClick={() => void handleDelete(user)}
                      className="icon-btn bg-brand-coffee/10 text-brand-coffee hover:bg-brand-coffee/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Role reference */}
      <div className="card p-5">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand" />
          <h2 className="text-base font-extrabold text-ink">
            دليل الصلاحيات
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {ASSIGNABLE_ROLES.map((r) => (
            <div
              key={r}
              className="rounded-xl border border-line bg-cream/60 p-4"
            >
              <div className="flex items-center gap-2">
                <span className={ROLE_BADGE[r]}>
                  {ROLE_LABELS[r]}
                </span>
              </div>
              <p className="mt-2 text-xs leading-6 text-muted">
                {ROLE_HINTS[r]}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-start gap-2 rounded-xl bg-sand px-4 py-3 text-xs text-muted">
          <div className="flex items-center gap-1.5 font-bold text-ink">
            <KeyRound className="h-3.5 w-3.5 text-brand" />
            ملاحظات أمنية:
          </div>
          <span>
            لا يمكن حذف حسابك الحالي أو تغيير دورك بنفسك، ولا يمكن إزالة آخر
            مالك للعيادة. كلمات المرور مشفّرة ولا تظهر لأي مستخدم.
          </span>
        </div>
      </div>
    </div>
  );
}
