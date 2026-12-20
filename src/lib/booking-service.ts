import { prisma } from "@/lib/prisma";
import {
  getAvailableSlotsForDate,
  parseWeeklySchedule,
  TimeSlot,
} from "@/lib/schedule";

export interface CreateBookingInput {
  clinicId: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  serviceId?: string | null;
  startTime: Date;
  source?: "whatsapp_ai" | "dashboard" | "simulator" | "website";
  notes?: string;
}

/**
 * Query available time slots for a specific doctor and date inside a clinic.
 */
export async function queryAvailableSlots(params: {
  clinicId: string;
  doctorId: string;
  dateStr: string;
  durationMinutes?: number;
  now?: Date;
}): Promise<TimeSlot[]> {
  const clinic = await prisma.clinic.findUnique({
    where: { id: params.clinicId },
  });
  if (!clinic) return [];

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.dateStr);
  if (!match) return [];
  const dayStart = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    0,
    0,
    0,
    0
  );
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const bookings = await prisma.appointment.findMany({
    where: {
      clinicId: params.clinicId,
      doctorId: params.doctorId,
      status: { not: "cancelled" },
      startTime: { gte: dayStart, lt: dayEnd },
    },
    select: {
      startTime: true,
      endTime: true,
      status: true,
    },
  });

  const schedule = parseWeeklySchedule(clinic.workingHoursJson);
  return getAvailableSlotsForDate({
    dateStr: params.dateStr,
    schedule,
    slotDurationMinutes: params.durationMinutes ?? clinic.slotDurationMinutes,
    existingBookings: bookings,
    now: params.now,
  });
}

/**
 * Create a new appointment after verifying doctor/service ownership and checking slot conflicts.
 */
export async function createClinicBooking(input: CreateBookingInput) {
  const doctor = await prisma.doctor.findFirst({
    where: { id: input.doctorId, clinicId: input.clinicId, active: true },
  });
  if (!doctor) {
    throw new Error("الطبيب المحدد غير متاح في هذه العيادة");
  }

  const clinic = await prisma.clinic.findUnique({
    where: { id: input.clinicId },
  });
  if (!clinic) {
    throw new Error("العيادة غير موجودة");
  }

  let duration = clinic.slotDurationMinutes;
  let resolvedServiceId: string | null = null;
  if (input.serviceId) {
    const service = await prisma.service.findFirst({
      where: { id: input.serviceId, clinicId: input.clinicId, active: true },
    });
    if (!service) {
      throw new Error("الخدمة المحددة غير متاحة في هذه العيادة");
    }
    if (service.doctorId && service.doctorId !== doctor.id) {
      throw new Error("الخدمة المحددة غير متاحة مع هذا الطبيب");
    }
    duration = service.durationMinutes;
    resolvedServiceId = service.id;
  }

  const endTime = new Date(input.startTime.getTime() + duration * 60_000);

  // Keep the conflict check and insert in one transaction so simultaneous
  // booking requests are much less likely to reserve the same time slot.
  return prisma.$transaction(async (tx) => {
    const conflict = await tx.appointment.findFirst({
      where: {
        clinicId: input.clinicId,
        doctorId: doctor.id,
        status: { not: "cancelled" },
        startTime: { lt: endTime },
        endTime: { gt: input.startTime },
      },
    });

    if (conflict) {
      throw new Error("هذا الموعد محجوز بالفعل، يرجى اختيار موعد آخر");
    }

    const normalizedPhone = input.patientPhone.replace(/\s+/g, "").trim();
    const patient = await tx.patient.upsert({
      where: {
        clinicId_phone: {
          clinicId: input.clinicId,
          phone: normalizedPhone,
        },
      },
      update: { name: input.patientName },
      create: {
        clinicId: input.clinicId,
        name: input.patientName,
        phone: normalizedPhone,
      },
    });

    return tx.appointment.create({
      data: {
        clinicId: input.clinicId,
        patientId: patient.id,
        doctorId: doctor.id,
        serviceId: resolvedServiceId,
        startTime: input.startTime,
        endTime,
        status: "confirmed",
        source: input.source ?? "dashboard",
        notes: input.notes ?? null,
      },
      include: {
        patient: true,
        doctor: true,
        service: true,
      },
    });
  });
}
