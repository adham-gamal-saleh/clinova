export type WeekdayKey =
  | "sun"
  | "mon"
  | "tue"
  | "wed"
  | "thu"
  | "fri"
  | "sat";

export interface DaySchedule {
  enabled: boolean;
  open: string; // "HH:MM"
  close: string; // "HH:MM"
}

export type WeeklySchedule = Record<WeekdayKey, DaySchedule>;

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = {
  sat: { enabled: true, open: "12:00", close: "22:00" },
  sun: { enabled: true, open: "12:00", close: "22:00" },
  mon: { enabled: true, open: "12:00", close: "22:00" },
  tue: { enabled: true, open: "12:00", close: "22:00" },
  wed: { enabled: true, open: "12:00", close: "22:00" },
  thu: { enabled: true, open: "12:00", close: "21:00" },
  fri: { enabled: false, open: "14:00", close: "20:00" },
};

const WEEKDAY_INDEX_TO_KEY: WeekdayKey[] = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
];

export const WEEKDAY_ARABIC_LABELS: Record<WeekdayKey, string> = {
  sat: "السبت",
  sun: "الأحد",
  mon: "الإثنين",
  tue: "الثلاثاء",
  wed: "الأربعاء",
  thu: "الخميس",
  fri: "الجمعة",
};

/**
 * Parse a clinic's stored JSON working hours with safe defaults for missing days.
 */
export function parseWeeklySchedule(json: string | null | undefined): WeeklySchedule {
  if (!json) return { ...DEFAULT_WEEKLY_SCHEDULE };
  try {
    const parsed = JSON.parse(json) as Partial<WeeklySchedule>;
    return {
      sat: parsed.sat ?? DEFAULT_WEEKLY_SCHEDULE.sat,
      sun: parsed.sun ?? DEFAULT_WEEKLY_SCHEDULE.sun,
      mon: parsed.mon ?? DEFAULT_WEEKLY_SCHEDULE.mon,
      tue: parsed.tue ?? DEFAULT_WEEKLY_SCHEDULE.tue,
      wed: parsed.wed ?? DEFAULT_WEEKLY_SCHEDULE.wed,
      thu: parsed.thu ?? DEFAULT_WEEKLY_SCHEDULE.thu,
      fri: parsed.fri ?? DEFAULT_WEEKLY_SCHEDULE.fri,
    };
  } catch {
    return { ...DEFAULT_WEEKLY_SCHEDULE };
  }
}

/**
 * Convert "HH:MM" string to total minutes from midnight.
 */
export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/**
 * Format a Date object into "HH:MM" (24-hour local).
 */
export function formatTimeHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

/**
 * Format a Date object into "YYYY-MM-DD" (local calendar date).
 */
export function formatDateYYYYMMDD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Format a Date into a friendly Arabic date & time label.
 */
export function formatArabicDateTime(date: Date): string {
  return date.toLocaleString("ar-EG", {
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export interface BookedInterval {
  startTime: Date;
  endTime: Date;
  status: string;
}

export interface TimeSlot {
  startTime: Date;
  endTime: Date;
  label: string; // e.g., "14:30"
  arabicLabel: string; // e.g., "2:30 م"
}

/**
 * Generate available appointment slots for a given date, schedule, and existing bookings.
 */
export function getAvailableSlotsForDate(params: {
  dateStr: string; // YYYY-MM-DD
  schedule: WeeklySchedule;
  slotDurationMinutes: number;
  existingBookings: BookedInterval[];
  now?: Date;
}): TimeSlot[] {
  const { dateStr, schedule, slotDurationMinutes, existingBookings } = params;
  const now = params.now ?? new Date();

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return [];

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dayDate = new Date(year, month, day, 0, 0, 0, 0);
  if (Number.isNaN(dayDate.getTime())) return [];

  const weekdayKey = WEEKDAY_INDEX_TO_KEY[dayDate.getDay()];
  const dayConfig = schedule[weekdayKey];
  if (!dayConfig || !dayConfig.enabled) return [];

  const openMinutes = parseTimeToMinutes(dayConfig.open);
  const closeMinutes = parseTimeToMinutes(dayConfig.close);
  const duration = Math.max(10, slotDurationMinutes);

  const activeBookings = existingBookings.filter(
    (b) => b.status !== "cancelled"
  );

  const slots: TimeSlot[] = [];

  for (
    let minute = openMinutes;
    minute + duration <= closeMinutes;
    minute += duration
  ) {
    const startTime = new Date(
      year,
      month,
      day,
      Math.floor(minute / 60),
      minute % 60,
      0,
      0
    );
    const endTime = new Date(startTime.getTime() + duration * 60_000);

    // Skip slots already in the past (with a 15-minute buffer)
    if (startTime.getTime() < now.getTime() + 15 * 60_000) {
      continue;
    }

    const overlaps = activeBookings.some(
      (b) => startTime < b.endTime && endTime > b.startTime
    );
    if (overlaps) continue;

    slots.push({
      startTime,
      endTime,
      label: formatTimeHHMM(startTime),
      arabicLabel: startTime.toLocaleTimeString("ar-EG", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    });
  }

  return slots;
}
