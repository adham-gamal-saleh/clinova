import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { prisma } from "@/lib/prisma";

const doctorSchema = z.object({
  name: z.string().trim().min(2, "اسم الطبيب مطلوب").max(100),
  specialty: z.string().trim().min(2, "التخصص مطلوب").max(120),
  bio: z.string().trim().max(500).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const doctors = await prisma.doctor.findMany({
    where: { clinicId: session.clinicId },
    include: { _count: { select: { appointments: true, services: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ doctors });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  if (!isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "إضافة الأطباء متاحة لمديري العيادة فقط" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = doctorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const doctor = await prisma.doctor.create({
      data: {
        clinicId: session.clinicId,
        name: parsed.data.name,
        specialty: parsed.data.specialty,
        bio: parsed.data.bio || null,
      },
    });

    return NextResponse.json({ doctor }, { status: 201 });
  } catch (error) {
    console.error("Create doctor error:", error);
    return NextResponse.json({ error: "تعذر إضافة الطبيب" }, { status: 500 });
  }
}
