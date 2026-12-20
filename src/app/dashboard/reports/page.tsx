import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpLeft,
  BarChart3,
  CalendarCheck,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { formatMoney, formatNumber } from "@/lib/format";
import {
  APPOINTMENT_STATUSES,
  STATUS_META,
  SOURCE_LABELS,
} from "@/lib/status";
import { BarChart, DonutChart, ProgressList } from "@/components/Charts";

export const dynamic = "force-dynamic";

const MONTHS_BACK = 6;

export default async function ReportsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!isAdminRole(session.role) && session.role !== "doctor") {
    redirect("/dashboard");
  }

  const clinicId = session.clinicId;
  const now = new Date();
  const startOfRange = new Date(
    now.getFullYear(),
    now.getMonth() - (MONTHS_BACK - 1),
    1
  );

  const [clinic, appointments, statusGroups, doctors, services, newPatients] =
    await Promise.all([
      prisma.clinic.findUnique({ where: { id: clinicId } }),
      prisma.appointment.findMany({
        where: { clinicId, startTime: { gte: startOfRange } },
        select: {
          startTime: true,
          status: true,
          source: true,
          doctorId: true,
          service: { select: { id: true, name: true, price: true } },
        },
        orderBy: { startTime: "asc" },
      }),
      prisma.appointment.groupBy({
        by: ["status"],
        where: { clinicId },
        _count: { _all: true },
      }),
      prisma.doctor.findMany({
        where: { clinicId },
        select: { id: true, name: true, specialty: true },
      }),
      prisma.service.findMany({
        where: { clinicId },
        select: { id: true, name: true, price: true },
      }),
      prisma.patient.findMany({
        where: { clinicId, createdAt: { gte: startOfRange } },
        select: { createdAt: true },
      }),
    ]);

  const currency = clinic?.currency ?? "EGP";

  const months = Array.from({ length: MONTHS_BACK }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (MONTHS_BACK - 1) + i, 1);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("ar-EG", { month: "short" }),
      count: 0,
      revenue: 0,
      newPatients: 0,
    };
  });
  const monthIndex = new Map(months.map((m, i) => [m.key, i]));

  const statusMap = new Map(statusGroups.map((g) => [g.status, g._count._all]));
  const statusSegments = APPOINTMENT_STATUSES.map((status) => ({
    label: STATUS_META[status].label,
    value: statusMap.get(status) ?? 0,
    color: STATUS_META[status].color,
  }));
  const totalAppointments = statusGroups.reduce(
    (sum, g) => sum + g._count._all,
    0
  );

  const doctorStats = new Map<string, number>();
  const serviceStats = new Map<string, { count: number; revenue: number }>();
  const sourceStats = new Map<string, number>();
  let rangeRevenue = 0;
  let rangeCompleted = 0;
  let rangeCancelled = 0;

  for (const appt of appointments) {
    const mKey = `${appt.startTime.getFullYear()}-${appt.startTime.getMonth()}`;
    const mIdx = monthIndex.get(mKey);
    if (mIdx !== undefined) {
      months[mIdx].count += 1;
    }

    if (appt.status === "completed") {
      const price = appt.service?.price ?? 0;
      rangeRevenue += price;
      rangeCompleted += 1;
      if (mIdx !== undefined) months[mIdx].revenue += price;
      if (appt.service) {
        const prev = serviceStats.get(appt.service.id) ?? {
          count: 0,
          revenue: 0,
        };
        serviceStats.set(appt.service.id, {
          count: prev.count + 1,
          revenue: prev.revenue + price,
        });
      }
    }
    if (appt.status === "cancelled") rangeCancelled += 1;

    doctorStats.set(appt.doctorId, (doctorStats.get(appt.doctorId) ?? 0) + 1);
    const src = appt.source ?? "dashboard";
    sourceStats.set(src, (sourceStats.get(src) ?? 0) + 1);
  }

  for (const p of newPatients) {
    const mKey = `${p.createdAt.getFullYear()}-${p.createdAt.getMonth()}`;
    const mIdx = monthIndex.get(mKey);
    if (mIdx !== undefined) months[mIdx].newPatients += 1;
  }

  const doctorNames = new Map(doctors.map((d) => [d.id, d]));
  const topDoctors = [...doctorStats.entries()]
    .map(([id, value]) => ({
      label: doctorNames.get(id)?.name ?? "طبيب محذوف",
      sublabel: doctorNames.get(id)?.specialty,
      value,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const topServices = [...serviceStats.entries()]
    .map(([id, stat]) => {
      const svc = services.find((s) => s.id === id);
      return {
        label: svc?.name ?? "خدمة محذوفة",
        sublabel: `${formatNumber(stat.count)} حجز`,
        value: stat.revenue,
      };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const sourceColors: Record<string, string> = {
    whatsapp_ai: "#3B7565",
    dashboard: "#7B5238",
    website: "#C9A24B",
    simulator: "#4A2F1F",
  };
  const sourceSegments = [...sourceStats.entries()]
    .map(([source, value]) => ({
      label: SOURCE_LABELS[source] ?? source,
      value,
      color: sourceColors[source] ?? "#C9B6A5",
    }))
    .sort((a, b) => b.value - a.value);

  const completionRate =
    rangeCompleted + rangeCancelled > 0
      ? Math.round((rangeCompleted / (rangeCompleted + rangeCancelled)) * 100)
      : 0;

  const summaryCards = [
    {
      label: `مواعيد آخر ${MONTHS_BACK} أشهر`,
      value: formatNumber(appointments.length),
      icon: CalendarCheck,
    },
    {
      label: `إيرادات آخر ${MONTHS_BACK} أشهر`,
      value: formatMoney(rangeRevenue, currency),
      icon: Wallet,
    },
    {
      label: "معدل اكتمال المواعيد",
      value: `${completionRate.toLocaleString("ar-EG")}%`,
      icon: TrendingUp,
    },
    {
      label: "مرضى جدد في الفترة",
      value: formatNumber(newPatients.length),
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">التحليلات</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
            التقارير والتحليلات
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            أداء العيادة خلال آخر {MONTHS_BACK} أشهر — {clinic?.name ?? "العيادة"}
          </p>
        </div>
        <Link
          href="/dashboard/appointments"
          className="btn-secondary inline-flex items-center gap-1.5 text-xs"
        >
          عرض المواعيد
          <ArrowUpLeft className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-bold text-muted">
                  {card.label}
                </span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-brand">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-black text-ink">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Monthly charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-5 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-brand" />
            <div>
              <h2 className="text-base font-extrabold text-ink">
                المواعيد الشهرية
              </h2>
              <p className="text-xs text-muted">إجمالي المواعيد لكل شهر</p>
            </div>
          </div>
          <BarChart
            data={months.map((m) => ({ label: m.label, value: m.count }))}
            color="#7B5238"
            height={190}
          />
        </div>

        <div className="card p-5">
          <div className="mb-5 flex items-center gap-2">
            <Wallet className="h-5 w-5 text-brand" />
            <div>
              <h2 className="text-base font-extrabold text-ink">
                الإيرادات الشهرية
              </h2>
              <p className="text-xs text-muted">
                قيمة الخدمات للمواعيد المكتملة
              </p>
            </div>
          </div>
          <BarChart
            data={months.map((m) => ({ label: m.label, value: m.revenue }))}
            color="#3B7565"
            height={190}
            formatValue={(v) => formatMoney(v, currency)}
          />
        </div>
      </div>

      {/* Status + Sources */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-base font-extrabold text-ink">
            توزيع حالات المواعيد
          </h2>
          <p className="mb-5 mt-0.5 text-xs text-muted">
            إجمالي كل المواعيد المسجلة
          </p>
          {totalAppointments === 0 ? (
            <div className="rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">
              لا توجد مواعيد بعد
            </div>
          ) : (
            <DonutChart
              segments={statusSegments}
              size={150}
              centerValue={formatNumber(totalAppointments)}
              centerLabel="موعد"
            />
          )}
        </div>

        <div className="card p-5">
          <h2 className="text-base font-extrabold text-ink">
            مصادر الحجوزات
          </h2>
          <p className="mb-5 mt-0.5 text-xs text-muted">
            خلال آخر {MONTHS_BACK} أشهر
          </p>
          {sourceSegments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">
              لا توجد حجوزات في هذه الفترة
            </div>
          ) : (
            <DonutChart
              segments={sourceSegments}
              size={150}
              centerValue={formatNumber(appointments.length)}
              centerLabel="حجز"
            />
          )}
        </div>
      </div>

      {/* Top lists */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-base font-extrabold text-ink">
            أكثر الأطباء حجزاً
          </h2>
          {topDoctors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line py-8 text-center text-sm text-muted">
              لا توجد بيانات كافية
            </div>
          ) : (
            <ProgressList
              items={topDoctors}
              color="#7B5238"
              formatValue={(v) => `${formatNumber(v)} موعد`}
            />
          )}
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-base font-extrabold text-ink">
            الخدمات الأعلى إيراداً
          </h2>
          {topServices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line py-8 text-center text-sm text-muted">
              لا توجد مواعيد مكتملة بخدمات مسجلة بعد
            </div>
          ) : (
            <ProgressList
              items={topServices}
              color="#3B7565"
              formatValue={(v) => formatMoney(v, currency)}
            />
          )}
        </div>
      </div>

      {/* Monthly detail table */}
      <div className="card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-base font-extrabold text-ink">
            التفاصيل الشهرية
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-right text-sm">
            <thead className="bg-sand/60 text-xs text-muted">
              <tr>
                <th className="px-5 py-3 font-bold">الشهر</th>
                <th className="px-5 py-3 font-bold">المواعيد</th>
                <th className="px-5 py-3 font-bold">الإيرادات</th>
                <th className="px-5 py-3 font-bold">مرضى جدد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {[...months].reverse().map((m) => (
                <tr key={m.key} className="hover:bg-cream/70">
                  <td className="px-5 py-3 font-bold text-ink">{m.label}</td>
                  <td className="px-5 py-3 text-muted">
                    {formatNumber(m.count)}
                  </td>
                  <td className="px-5 py-3 text-muted">
                    {formatMoney(m.revenue, currency)}
                  </td>
                  <td className="px-5 py-3 text-muted">
                    {formatNumber(m.newPatients)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
