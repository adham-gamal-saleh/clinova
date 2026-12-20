import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpLeft,
  Bot,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock3,
  MessageSquare,
  PhoneCall,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  formatArabicTime,
  formatMoney,
  formatShortDate,
} from "@/lib/format";
import { formatArabicDateTime } from "@/lib/schedule";
import {
  APPOINTMENT_STATUSES,
  STATUS_META,
  sourceLabel,
  statusBadge,
  statusColor,
  statusLabel,
} from "@/lib/status";
import { BarChart, DonutChart } from "@/components/Charts";

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const clinicId = session.clinicId;
  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0
  );
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfSevenDaysAgo = new Date(startOfToday);
  startOfSevenDaysAgo.setDate(startOfSevenDaysAgo.getDate() - 6);

  const [
    clinic,
    patientsCount,
    doctorsCount,
    todayAppointments,
    upcomingCount,
    completedCount,
    statusGroups,
    last7Days,
    completedThisMonth,
    autoBookedCount,
    conversationsCount,
    recentAppointments,
    recentMessages,
  ] = await Promise.all([
    prisma.clinic.findUnique({ where: { id: clinicId } }),
    prisma.patient.count({ where: { clinicId } }),
    prisma.doctor.count({ where: { clinicId, active: true } }),
    prisma.appointment.findMany({
      where: {
        clinicId,
        startTime: { gte: startOfToday, lt: endOfToday },
      },
      include: { patient: true, doctor: true, service: true },
      orderBy: { startTime: "asc" },
    }),
    prisma.appointment.count({
      where: {
        clinicId,
        status: { in: ["pending", "confirmed"] },
        startTime: { gte: now },
      },
    }),
    prisma.appointment.count({
      where: { clinicId, status: "completed" },
    }),
    prisma.appointment.groupBy({
      by: ["status"],
      where: { clinicId },
      _count: { _all: true },
    }),
    prisma.appointment.findMany({
      where: {
        clinicId,
        status: { not: "cancelled" },
        startTime: { gte: startOfSevenDaysAgo, lt: endOfToday },
      },
      select: { startTime: true },
    }),
    prisma.appointment.findMany({
      where: {
        clinicId,
        status: "completed",
        startTime: { gte: startOfMonth },
      },
      select: { service: { select: { price: true } } },
    }),
    prisma.appointment.count({
      where: { clinicId, source: { in: ["whatsapp_ai", "simulator"] } },
    }),
    prisma.conversation.count({ where: { clinicId } }),
    prisma.appointment.findMany({
      where: { clinicId },
      include: { patient: true, doctor: true },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.message.findMany({
      where: { conversation: { clinicId } },
      include: { conversation: { include: { patient: true } } },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
  ]);

  const currency = clinic?.currency ?? "EGP";
  const monthlyRevenue = completedThisMonth.reduce(
    (sum, a) => sum + (a.service?.price ?? 0),
    0
  );

  const todayActive = todayAppointments.filter((a) => a.status !== "cancelled");
  const todayDone = todayAppointments.filter((a) => a.status === "completed");

  const statusMap = new Map(statusGroups.map((g) => [g.status, g._count._all]));
  const statusSegments = APPOINTMENT_STATUSES.map((status) => ({
    label: STATUS_META[status].label,
    value: statusMap.get(status) ?? 0,
    color: STATUS_META[status].color,
  }));

  const dayBuckets = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(startOfSevenDaysAgo);
    day.setDate(day.getDate() + i);
    return {
      key: day.toDateString(),
      label: day.toLocaleDateString("ar-EG", { weekday: "short" }),
      value: 0,
    };
  });
  const dayIndex = new Map(dayBuckets.map((b, i) => [b.key, i]));
  for (const appt of last7Days) {
    const idx = dayIndex.get(appt.startTime.toDateString());
    if (idx !== undefined) dayBuckets[idx].value += 1;
  }

  const kpis = [
    {
      label: "إجمالي المرضى",
      value: patientsCount.toLocaleString("ar-EG"),
      hint: `${conversationsCount.toLocaleString("ar-EG")} محادثة مسجلة`,
      icon: Users,
      href: "/dashboard/patients",
    },
    {
      label: "الأطباء النشطون",
      value: doctorsCount.toLocaleString("ar-EG"),
      hint: `${autoBookedCount.toLocaleString("ar-EG")} حجز عبر الرد الآلي`,
      icon: Stethoscope,
      href: "/dashboard/services",
    },
    {
      label: "مواعيد اليوم",
      value: `${todayActive.length.toLocaleString("ar-EG")} / ${todayAppointments.length.toLocaleString("ar-EG")}`,
      hint: `${todayDone.length.toLocaleString("ar-EG")} مكتمل اليوم`,
      icon: CalendarCheck,
      href: "/dashboard/appointments",
    },
    {
      label: "المواعيد القادمة",
      value: upcomingCount.toLocaleString("ar-EG"),
      hint: `${completedCount.toLocaleString("ar-EG")} موعد مكتمل إجمالاً`,
      icon: CalendarClock,
      href: "/dashboard/appointments",
    },
    {
      label: "إيرادات الشهر الحالي",
      value: formatMoney(monthlyRevenue, currency),
      hint: "من المواعيد المكتملة",
      icon: Wallet,
      href: "/dashboard/reports",
    },
  ];

  type ActivityItem = {
    id: string;
    at: Date;
    icon: typeof CalendarCheck;
    title: string;
    detail: string;
    href: string;
  };

  const activity: ActivityItem[] = [
    ...recentAppointments.map((a) => ({
      id: `appt-${a.id}`,
      at: a.createdAt,
      icon: CalendarCheck,
      title: `موعد جديد لـ ${a.patient.name}`,
      detail: `${a.doctor.name} • ${formatArabicDateTime(a.startTime)} • ${sourceLabel(a.source)}`,
      href: "/dashboard/appointments",
    })),
    ...recentMessages.map((m) => ({
      id: `msg-${m.id}`,
      at: m.createdAt,
      icon: MessageSquare,
      title: `${m.sender === "patient" ? "رسالة من" : "رد على"} ${m.conversation.patient?.name ?? "زائر"}`,
      detail: m.content.length > 70 ? `${m.content.slice(0, 70)}…` : m.content,
      href: "/dashboard/inbox",
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">لوحة التحكم</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
            مرحباً، {session.name}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            نظرة شاملة على أداء {clinic?.name ?? "العيادة"} اليوم
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/dashboard/appointments" className="btn-primary">
            <CalendarCheck className="h-4 w-4" />
            إدارة المواعيد
          </Link>
          <Link href="/dashboard/simulator" className="btn-secondary">
            <Bot className="h-4 w-4" />
            تجربة الرد الآلي
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              href={kpi.href}
              className="card card-hover group p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-bold text-muted">{kpi.label}</span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-brand transition-colors group-hover:bg-brand group-hover:text-cream">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-black text-ink">{kpi.value}</p>
              <p className="mt-1 text-[11px] font-semibold text-muted">
                {kpi.hint}
              </p>
            </Link>
          );
        })}
      </div>

      {/* AI status banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-sand px-5 py-4">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              clinic?.aiEnabled
                ? "bg-brand-green text-white"
                : "bg-brand-chocolate text-ondark"
            }`}
          >
            <PhoneCall className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-ink">
              حالة الرد التلقائي:{" "}
              <span
                className={
                  clinic?.aiEnabled ? "text-brand-green" : "text-brand"
                }
              >
                {clinic?.aiEnabled ? "مفعّل ويعمل الآن" : "متوقف مؤقتاً"}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {clinic?.whatsappPhoneNumberId
                ? "حساب WhatsApp Cloud API مربوط وجاهز للاستقبال."
                : "لم يتم ربط رقم واتساب رسمي بعد — يمكنك الاختبار فوراً من شاشة تجربة الرد الآلي."}
            </p>
          </div>
        </div>
        <Link href="/dashboard/settings" className="btn-secondary text-xs">
          ضبط الإعدادات والربط
        </Link>
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-3">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-ink">
                المواعيد خلال آخر 7 أيام
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                عدد المواعيد غير الملغاة يومياً
              </p>
            </div>
          </div>
          <BarChart data={dayBuckets} color="#7B5238" height={190} />
        </div>

        <div className="card p-5 lg:col-span-2">
          <h2 className="text-base font-extrabold text-ink">
            توزيع حالات المواعيد
          </h2>
          <p className="mb-5 mt-0.5 text-xs text-muted">لكل المواعيد المسجلة</p>
          {statusGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">
              لا توجد مواعيد بعد
            </div>
          ) : (
            <DonutChart
              segments={statusSegments}
              size={150}
              centerValue={statusGroups
                .reduce((sum, g) => sum + g._count._all, 0)
                .toLocaleString("ar-EG")}
              centerLabel="موعد"
            />
          )}
        </div>
      </div>

      {/* Today's schedule + Activity */}
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-ink">
                جدول مواعيد اليوم
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                {now.toLocaleDateString("ar-EG", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </p>
            </div>
            <Link
              href="/dashboard/appointments"
              className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
            >
              عرض الكل
              <ArrowUpLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          {todayAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
              لا توجد مواعيد محجوزة اليوم. يمكنك إضافة موعد يدوياً من صفحة
              المواعيد أو تجربة الرد الآلي.
            </div>
          ) : (
            <ul className="space-y-3">
              {todayAppointments.map((appt) => (
                <li
                  key={appt.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-cream/60 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-xs font-extrabold text-brand">
                      {formatArabicTime(appt.startTime)}
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-ink">
                        {appt.patient.name}
                      </p>
                      <p className="text-xs text-muted">
                        {appt.doctor.name}
                        {appt.service ? ` • ${appt.service.name}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className={statusBadge(appt.status)}>
                    {statusLabel(appt.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5 lg:col-span-2">
          <h2 className="text-base font-extrabold text-ink">آخر النشاطات</h2>
          <p className="mb-4 mt-0.5 text-xs text-muted">
            أحدث المواعيد والرسائل الواردة
          </p>
          {activity.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
              لا يوجد نشاط بعد
            </div>
          ) : (
            <ul className="space-y-3.5">
              {activity.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sand text-brand">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={item.href}
                        className="block truncate text-sm font-bold text-ink hover:text-brand"
                      >
                        {item.title}
                      </Link>
                      <p className="truncate text-xs text-muted">
                        {item.detail}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-muted/80">
                        <Clock3 className="h-3 w-3" />
                        {formatShortDate(item.at)} •{" "}
                        {formatArabicTime(item.at)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Quick status strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {APPOINTMENT_STATUSES.map((status) => {
          const count = statusMap.get(status) ?? 0;
          const meta = STATUS_META[status];
          return (
            <div
              key={status}
              className="flex items-center justify-between rounded-xl border border-line bg-card px-4 py-3"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-muted">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: statusColor(status) }}
                />
                {meta.label}
              </span>
              <span className="text-sm font-black text-ink">
                {count.toLocaleString("ar-EG")}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
