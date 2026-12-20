import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createClinicBooking,
  queryAvailableSlots,
} from "@/lib/booking-service";

const createAppointmentSchema = z.object({
  patientName: z.string().min(2, "اسم المريض مطلوب"),
  patientPhone: z.string().min(6, "رقم الهاتف مطلوب"),
  doctorId: z.string().min(1, "يرجى اختيار الطبيب"),
  serviceId: z.string().nullable().optional(),
  startTime: z.string().datetime({ message: "صيغة الوقت غير صحيحة" }),
  notes: z.string().optional(),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const slotsForDate = searchParams.get("slotsForDate");
  const doctorId = searchParams.get("doctorId");

  if (slotsForDate && doctorId) {
    const slots = await queryAvailableSlots({
      clinicId: session.clinicId,
      doctorId,
      dateStr: slotsForDate,
    });
    return NextResponse.json({
      slots: slots.map((s) => ({
        startTime: s.startTime.toISOString(),
        endTime: s.endTime.toISOString(),
        label: s.label,
        arabicLabel: s.arabicLabel,
      })),
    });
  }

  const status = searchParams.get("status");
  const where: {
    clinicId: string;
    status?: string;
  } = { clinicId: session.clinicId };
  if (status && status !== "all") {
    where.status = status;
  }

  const appointments = await prisma.appointment.findMany({
    where,
    include: {
      patient: true,
      doctor: true,
      service: true,
    },
    orderBy: { startTime: "asc" },
  });

  return NextResponse.json({ appointments });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const appointment = await createClinicBooking({
      clinicId: session.clinicId,
      patientName: parsed.data.patientName,
      patientPhone: parsed.data.patientPhone,
      doctorId: parsed.data.doctorId,
      serviceId: parsed.data.serviceId,
      startTime: new Date(parsed.data.startTime),
      source: "dashboard",
      notes: parsed.data.notes,
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "تعذر إنشاء الموعد";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
