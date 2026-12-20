import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patientSchema = z.object({
  name: z.string().trim().min(2, "اسم المريض مطلوب").max(100),
  phone: z.string().trim().min(6, "رقم الهاتف مطلوب").max(25),
  notes: z.string().trim().max(500).optional().nullable(),
});

function normalizePhone(phone: string): string {
  return phone.replace(/[\s-]+/g, "");
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);

  const patients = await prisma.patient.findMany({
    where: {
      clinicId: session.clinicId,
      ...(q
        ? { OR: [{ name: { contains: q } }, { phone: { contains: q } }] }
        : {}),
    },
    include: {
      _count: { select: { appointments: true, conversations: true } },
      appointments: {
        orderBy: { startTime: "desc" },
        take: 1,
        select: { startTime: true, status: true },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ patients });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = patientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const phone = normalizePhone(parsed.data.phone);
    const existing = await prisma.patient.findUnique({
      where: {
        clinicId_phone: { clinicId: session.clinicId, phone },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "يوجد مريض مسجل بنفس رقم الهاتف بالفعل" },
        { status: 409 }
      );
    }

    const patient = await prisma.patient.create({
      data: {
        clinicId: session.clinicId,
        name: parsed.data.name,
        phone,
        notes: parsed.data.notes || null,
      },
    });

    return NextResponse.json({ patient }, { status: 201 });
  } catch (error) {
    console.error("Create patient error:", error);
    return NextResponse.json(
      { error: "تعذر إضافة المريض" },
      { status: 500 }
    );
  }
}
