import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({
  name: z.string().trim().min(2, "اسم المريض مطلوب").max(100).optional(),
  phone: z.string().trim().min(6, "رقم الهاتف مطلوب").max(25).optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

function normalizePhone(phone: string): string {
  return phone.replace(/[\s-]+/g, "");
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!existing) {
    return NextResponse.json({ error: "المريض غير موجود" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const data: { name?: string; phone?: string; notes?: string | null } = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.notes !== undefined) {
      data.notes = parsed.data.notes || null;
    }
    if (parsed.data.phone !== undefined) {
      const phone = normalizePhone(parsed.data.phone);
      if (phone !== existing.phone) {
        const duplicate = await prisma.patient.findUnique({
          where: {
            clinicId_phone: { clinicId: session.clinicId, phone },
          },
        });
        if (duplicate && duplicate.id !== existing.id) {
          return NextResponse.json(
            { error: "يوجد مريض آخر مسجل بنفس رقم الهاتف" },
            { status: 409 }
          );
        }
      }
      data.phone = phone;
    }

    const patient = await prisma.patient.update({
      where: { id },
      data,
    });

    return NextResponse.json({ patient });
  } catch (error) {
    console.error("Update patient error:", error);
    return NextResponse.json(
      { error: "تعذر تحديث بيانات المريض" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!existing) {
    return NextResponse.json({ error: "المريض غير موجود" }, { status: 404 });
  }

  await prisma.patient.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
