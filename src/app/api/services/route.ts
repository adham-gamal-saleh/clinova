import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { prisma } from "@/lib/prisma";

const serviceSchema = z.object({
  name: z.string().trim().min(2, "اسم الخدمة مطلوب").max(120),
  description: z.string().trim().max(500).optional(),
  price: z.number().int().min(0),
  durationMinutes: z.number().int().min(10).max(180).default(30),
  doctorId: z.string().nullable().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const services = await prisma.service.findMany({
    where: { clinicId: session.clinicId },
    include: {
      doctor: { select: { id: true, name: true } },
      _count: { select: { appointments: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ services });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  if (!isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "إضافة الخدمات متاحة لمديري العيادة فقط" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = serviceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    if (parsed.data.doctorId) {
      const doctor = await prisma.doctor.findFirst({
        where: { id: parsed.data.doctorId, clinicId: session.clinicId },
      });
      if (!doctor) {
        return NextResponse.json(
          { error: "الطبيب المحدد غير موجود" },
          { status: 400 }
        );
      }
    }

    const service = await prisma.service.create({
      data: {
        clinicId: session.clinicId,
        doctorId: parsed.data.doctorId ?? null,
        name: parsed.data.name,
        description: parsed.data.description || null,
        price: parsed.data.price,
        durationMinutes: parsed.data.durationMinutes,
      },
      include: { doctor: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    console.error("Create service error:", error);
    return NextResponse.json({ error: "تعذر إضافة الخدمة" }, { status: 500 });
  }
}
