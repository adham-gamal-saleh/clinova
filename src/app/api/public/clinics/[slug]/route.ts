import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createClinicBooking,
  queryAvailableSlots,
} from "@/lib/booking-service";

const bookingSchema = z.object({
  patientName: z.string().trim().min(2, "اكتب الاسم بشكل صحيح").max(100),
  patientPhone: z.string().trim().min(8, "رقم الهاتف غير صحيح").max(25),
  doctorId: z.string().min(1, "اختار الطبيب"),
  serviceId: z.string().nullable().optional(),
  startTime: z.string().datetime({ message: "الموعد المحدد غير صحيح" }),
});

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(req: Request, context: RouteContext) {
  const { slug } = await context.params;
  const clinic = await prisma.clinic.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      specialty: true,
      phone: true,
      address: true,
      city: true,
      currency: true,
      slotDurationMinutes: true,
      workingHoursJson: true,
      doctors: {
        where: { active: true },
        select: { id: true, name: true, specialty: true, bio: true },
        orderBy: { createdAt: "asc" },
      },
      services: {
        where: { active: true },
        select: {
          id: true,
          doctorId: true,
          name: true,
          description: true,
          price: true,
          durationMinutes: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!clinic) {
    return NextResponse.json({ error: "العيادة غير موجودة" }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const doctorId = searchParams.get("doctorId");
  const serviceId = searchParams.get("serviceId");
  let slots: { startTime: string; endTime: string; label: string; arabicLabel: string }[] = [];

  if (date && doctorId) {
    const doctorExists = clinic.doctors.some((doctor) => doctor.id === doctorId);
    const service = serviceId
      ? clinic.services.find((item) => item.id === serviceId)
      : null;

    if (!doctorExists || (serviceId && (!service || (service.doctorId && service.doctorId !== doctorId)))) {
      return NextResponse.json({ error: "الطبيب أو الخدمة غير متاحين" }, { status: 400 });
    }

    const available = await queryAvailableSlots({
      clinicId: clinic.id,
      doctorId,
      dateStr: date,
      durationMinutes: service?.durationMinutes,
    });
    slots = available.map((slot) => ({
      startTime: slot.startTime.toISOString(),
      endTime: slot.endTime.toISOString(),
      label: slot.label,
      arabicLabel: slot.arabicLabel,
    }));
  }

  return NextResponse.json({ clinic, slots });
}

export async function POST(req: Request, context: RouteContext) {
  const { slug } = await context.params;
  try {
    const body = await req.json();
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "راجع بيانات الحجز" },
        { status: 400 }
      );
    }

    const clinic = await prisma.clinic.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!clinic) {
      return NextResponse.json({ error: "العيادة غير موجودة" }, { status: 404 });
    }

    const appointment = await createClinicBooking({
      clinicId: clinic.id,
      patientName: parsed.data.patientName,
      patientPhone: parsed.data.patientPhone,
      doctorId: parsed.data.doctorId,
      serviceId: parsed.data.serviceId,
      startTime: new Date(parsed.data.startTime),
      source: "website",
    });

    return NextResponse.json(
      {
        message: "تم إرسال طلب الحجز بنجاح",
        appointment: {
          id: appointment.id,
          startTime: appointment.startTime,
          endTime: appointment.endTime,
          status: appointment.status,
          doctor: appointment.doctor,
          service: appointment.service,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "تعذر إتمام الحجز";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
