import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({
  status: z
    .enum(["confirmed", "pending", "cancelled", "completed", "no_show"])
    .optional(),
  notes: z.string().nullable().optional(),
  startTime: z.string().datetime().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.appointment.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!existing) {
    return NextResponse.json({ error: "الموعد غير موجود" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const updateData: {
    status?: string;
    notes?: string | null;
    startTime?: Date;
    endTime?: Date;
  } = {};

  if (parsed.data.status) updateData.status = parsed.data.status;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;
  if (parsed.data.startTime) {
    const newStart = new Date(parsed.data.startTime);
    const durationMs = existing.endTime.getTime() - existing.startTime.getTime();
    updateData.startTime = newStart;
    updateData.endTime = new Date(newStart.getTime() + durationMs);
  }

  const appointment = await prisma.appointment.update({
    where: { id },
    data: updateData,
    include: {
      patient: true,
      doctor: true,
      service: true,
    },
  });

  return NextResponse.json({ appointment });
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
  const existing = await prisma.appointment.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!existing) {
    return NextResponse.json({ error: "الموعد غير موجود" }, { status: 404 });
  }

  await prisma.appointment.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
