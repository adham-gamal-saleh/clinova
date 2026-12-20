import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({
  name: z.string().trim().min(2).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  price: z.number().int().min(0).optional(),
  durationMinutes: z.number().int().min(10).max(180).optional(),
  doctorId: z.string().nullable().optional(),
  active: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  if (!isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "تعديل الخدمات متاح لمديري العيادة فقط" },
      { status: 403 }
    );
  }

  const { id } = await params;
  const existing = await prisma.service.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!existing) {
    return NextResponse.json({ error: "الخدمة غير موجودة" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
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

  const service = await prisma.service.update({
    where: { id },
    data: parsed.data,
    include: { doctor: { select: { id: true, name: true } } },
  });
  return NextResponse.json({ service });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  if (!isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "حذف الخدمات متاح لمديري العيادة فقط" },
      { status: 403 }
    );
  }

  const { id } = await params;
  const existing = await prisma.service.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!existing) {
    return NextResponse.json({ error: "الخدمة غير موجودة" }, { status: 404 });
  }

  await prisma.service.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
