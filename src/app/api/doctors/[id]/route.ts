import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({
  name: z.string().trim().min(2).optional(),
  specialty: z.string().trim().min(2).optional(),
  bio: z.string().trim().max(500).nullable().optional(),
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
      { error: "تعديل بيانات الأطباء متاح لمديري العيادة فقط" },
      { status: 403 }
    );
  }

  const { id } = await params;
  const existing = await prisma.doctor.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!existing) {
    return NextResponse.json({ error: "الطبيب غير موجود" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const doctor = await prisma.doctor.update({
    where: { id },
    data: parsed.data,
  });
  return NextResponse.json({ doctor });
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
      { error: "حذف الأطباء متاح لمديري العيادة فقط" },
      { status: 403 }
    );
  }

  const { id } = await params;
  const existing = await prisma.doctor.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!existing) {
    return NextResponse.json({ error: "الطبيب غير موجود" }, { status: 404 });
  }

  const appointmentsCount = await prisma.appointment.count({
    where: { doctorId: id },
  });
  if (appointmentsCount > 0) {
    return NextResponse.json(
      {
        error:
          "لا يمكن حذف الطبيب لوجود مواعيد مرتبطة به. يمكنك تعطيله بدلاً من ذلك.",
      },
      { status: 400 }
    );
  }

  await prisma.doctor.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
