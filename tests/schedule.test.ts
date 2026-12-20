import { describe, expect, it } from "vitest";
import {
  DEFAULT_WEEKLY_SCHEDULE,
  getAvailableSlotsForDate,
  parseWeeklySchedule,
} from "@/lib/schedule";

describe("schedule availability engine", () => {
  it("returns empty slots on disabled days like Friday", () => {
    // 2026-12-04 is a Friday
    const slots = getAvailableSlotsForDate({
      dateStr: "2026-12-04",
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      slotDurationMinutes: 30,
      existingBookings: [],
      now: new Date(2026, 11, 1, 9, 0, 0),
    });

    expect(slots).toHaveLength(0);
  });

  it("excludes overlapping confirmed bookings but keeps cancelled ones open", () => {
    // 2026-12-05 is a Saturday (open 12:00 - 22:00)
    const slots = getAvailableSlotsForDate({
      dateStr: "2026-12-05",
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      slotDurationMinutes: 30,
      existingBookings: [
        {
          startTime: new Date(2026, 11, 5, 12, 0, 0),
          endTime: new Date(2026, 11, 5, 12, 30, 0),
          status: "confirmed",
        },
        {
          startTime: new Date(2026, 11, 5, 12, 30, 0),
          endTime: new Date(2026, 11, 5, 13, 0, 0),
          status: "cancelled",
        },
      ],
      now: new Date(2026, 11, 5, 8, 0, 0),
    });

    const labels = slots.map((s) => s.label);
    expect(labels).not.toContain("12:00");
    expect(labels).toContain("12:30");
    expect(labels).toContain("21:30");
  });

  it("parses invalid JSON gracefully back to default schedule", () => {
    const parsed = parseWeeklySchedule("{broken");
    expect(parsed.sat.enabled).toBe(true);
    expect(parsed.fri.enabled).toBe(false);
  });
});
