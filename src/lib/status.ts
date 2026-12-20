export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";

export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
];

export const STATUS_META: Record<
  AppointmentStatus,
  { label: string; badge: string; color: string }
> = {
  confirmed: {
    label: "مؤكد",
    badge: "badge-green",
    color: "#3B7565",
  },
  pending: {
    label: "بانتظار التأكيد",
    badge: "badge-gold",
    color: "#C9A24B",
  },
  completed: {
    label: "مكتمل",
    badge: "badge-brown",
    color: "#7B5238",
  },
  cancelled: {
    label: "ملغي",
    badge: "badge-neutral",
    color: "#C9B6A5",
  },
  no_show: {
    label: "لم يحضر",
    badge: "badge-dark",
    color: "#4A2F1F",
  },
};

export const SOURCE_LABELS: Record<string, string> = {
  whatsapp_ai: "واتساب AI",
  dashboard: "حجز يدوي",
  simulator: "تجربة الرد الآلي",
  website: "صفحة الحجز",
};

export function statusLabel(status: string): string {
  return STATUS_META[status as AppointmentStatus]?.label ?? status;
}

export function statusBadge(status: string): string {
  return STATUS_META[status as AppointmentStatus]?.badge ?? "badge-neutral";
}

export function statusColor(status: string): string {
  return STATUS_META[status as AppointmentStatus]?.color ?? "#C9B6A5";
}

export function sourceLabel(source: string | null | undefined): string {
  if (!source) return "غير محدد";
  return SOURCE_LABELS[source] ?? source;
}
