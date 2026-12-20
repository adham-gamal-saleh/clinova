"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  Stethoscope,
  UserCog,
  Users,
  X,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { isAdminRole, roleLabel } from "@/lib/roles";

interface DashboardShellProps {
  clinicName: string;
  userName: string;
  role: string;
  children: React.ReactNode;
}

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "مساحة العمل",
    items: [
      { href: "/dashboard", label: "نظرة عامة", icon: LayoutDashboard },
      { href: "/dashboard/appointments", label: "المواعيد", icon: CalendarDays },
      { href: "/dashboard/patients", label: "المرضى", icon: Users },
      { href: "/dashboard/inbox", label: "صندوق الرسائل", icon: Inbox },
      {
        href: "/dashboard/simulator",
        label: "تجربة الرد الآلي",
        icon: MessageCircle,
      },
    ],
  },
  {
    label: "الإدارة",
    items: [
      {
        href: "/dashboard/services",
        label: "الأطباء والخدمات",
        icon: Stethoscope,
      },
      {
        href: "/dashboard/reports",
        label: "التقارير والتحليلات",
        icon: BarChart3,
        roles: ["owner", "admin", "doctor"],
      },
      {
        href: "/dashboard/users",
        label: "المستخدمون",
        icon: UserCog,
        roles: ["owner", "admin"],
      },
      {
        href: "/dashboard/settings",
        label: "الإعدادات والربط",
        icon: Settings,
        roles: ["owner", "admin"],
      },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "نظرة عامة",
  "/dashboard/appointments": "إدارة المواعيد",
  "/dashboard/patients": "سجل المرضى",
  "/dashboard/inbox": "صندوق الرسائل",
  "/dashboard/simulator": "تجربة الرد الآلي",
  "/dashboard/services": "الأطباء والخدمات",
  "/dashboard/reports": "التقارير والتحليلات",
  "/dashboard/users": "إدارة المستخدمين",
  "/dashboard/settings": "الإعدادات والربط",
};

function initialsOf(name: string): string {
  const cleaned = name
    .replace(/^(د\.?|dr\.?|أ\.?|م\.?)\s+/i, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "؟";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export default function DashboardShell({
  clinicName,
  userName,
  role,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString("ar-EG", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const admin = isAdminRole(role);

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
  })).filter((group) => group.items.length > 0);

  const activeTitle =
    PAGE_TITLES[pathname] ??
    PAGE_TITLES[
      Object.keys(PAGE_TITLES)
        .filter((key) => key !== "/dashboard" && pathname.startsWith(key))
        .sort((a, b) => b.length - a.length)[0] ?? ""
    ] ??
    "لوحة التحكم";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-2 pt-5">
        <Link href="/dashboard" aria-label="CLINOVA">
          <BrandLogo size="sm" tone="light" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="icon-btn text-ondark/70 hover:bg-white/10 lg:hidden"
          aria-label="إغلاق القائمة"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-4">
        <div className="rounded-xl bg-white/5 px-3.5 py-2.5 ring-1 ring-white/10">
          <p className="text-[10px] font-bold uppercase tracking-wide text-ondark/50">
            العيادة الحالية
          </p>
          <p className="mt-0.5 truncate text-sm font-bold text-ondark">
            {clinicName}
          </p>
        </div>
      </div>

      <nav className="scrollbar-thin mt-5 flex-1 space-y-6 overflow-y-auto px-4 pb-4">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[10px] font-extrabold tracking-wide text-ondark/40">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-brand text-cream shadow-sm"
                        : "text-ondark/70 hover:bg-white/5 hover:text-ondark"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-brand-gold" : "text-ondark/50 group-hover:text-ondark/80"
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-black text-cream">
            {initialsOf(userName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ondark">{userName}</p>
            <p className="text-[11px] text-ondark/50">{roleLabel(role)}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
            className="icon-btn text-ondark/60 hover:bg-white/10 hover:text-ondark"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        <Link
          href="/"
          className="mt-2 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-ondark/50 transition hover:bg-white/5 hover:text-ondark"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          زيارة الموقع الرئيسي
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream text-ink lg:flex">
      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-cream/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/dashboard" aria-label="CLINOVA">
          <BrandLogo size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-muted ring-1 ring-line sm:inline-block">
            {roleLabel(role)}
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="icon-btn border border-line bg-white text-ink"
            aria-label="فتح القائمة"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="إغلاق القائمة"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-brand-chocolate/60 backdrop-blur-[2px]"
          />
          <aside className="absolute inset-y-0 right-0 w-72 max-w-[85vw] overflow-y-auto bg-brand-chocolate shadow-lift">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 bg-brand-chocolate lg:block">
        {sidebarContent}
      </aside>

      {/* Main */}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 hidden items-center justify-between gap-4 border-b border-line bg-cream/90 px-8 py-4 backdrop-blur lg:flex">
          <div>
            <h2 className="text-lg font-extrabold text-ink">{activeTitle}</h2>
            <p className="mt-0.5 text-xs text-muted">{clinicName}</p>
          </div>
          <div className="flex items-center gap-3">
            {todayLabel && (
              <span className="rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-muted">
                {todayLabel}
              </span>
            )}
            <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white py-1.5 pl-3 pr-1.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-[11px] font-black text-cream">
                {initialsOf(userName)}
              </span>
              <div className="leading-tight">
                <p className="text-xs font-bold text-ink">{userName}</p>
                <p className="text-[10px] text-muted">{roleLabel(role)}</p>
              </div>
            </div>
            {admin && (
              <Link
                href="/dashboard/settings"
                className="icon-btn border border-line bg-white text-muted hover:bg-sand hover:text-ink"
                title="الإعدادات"
                aria-label="الإعدادات"
              >
                <Settings className="h-4 w-4" />
              </Link>
            )}
          </div>
        </header>

        <main className="animate-fade-up p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
