import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { processIncomingPatientMessage } from "@/lib/ai-agent";

const simSchema = z.object({
  patientName: z.string().min(2).default("عميل تجريبي"),
  patientPhone: z.string().min(6).default("201099887766"),
  message: z.string().min(1, "يرجى كتابة رسالة"),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const phone = searchParams.get("phone") || "201099887766";

  const patient = await prisma.patient.findUnique({
    where: {
      clinicId_phone: { clinicId: session.clinicId, phone },
    },
  });

  if (!patient) {
    return NextResponse.json({ messages: [], conversationId: null });
  }

  const conversation = await prisma.conversation.findUnique({
    where: {
      clinicId_patientId: { clinicId: session.clinicId, patientId: patient.id },
    },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  return NextResponse.json({
    conversationId: conversation?.id ?? null,
    messages: conversation?.messages ?? [],
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = simSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const result = await processIncomingPatientMessage({
      clinicId: session.clinicId,
      patientName: parsed.data.patientName,
      patientPhone: parsed.data.patientPhone,
      messageText: parsed.data.message,
      channel: "simulator",
    });

    const conversation = await prisma.conversation.findUnique({
      where: { id: result.conversationId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });

    return NextResponse.json({
      ...result,
      messages: conversation?.messages ?? [],
    });
  } catch (error) {
    console.error("Simulator error:", error);
    return NextResponse.json(
      { error: "حدث خطأ في محاكي المحادثة" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const phone = searchParams.get("phone") || "201099887766";

  const patient = await prisma.patient.findUnique({
    where: {
      clinicId_phone: { clinicId: session.clinicId, phone },
    },
  });

  if (patient) {
    await prisma.conversation.deleteMany({
      where: { clinicId: session.clinicId, patientId: patient.id },
    });
  }

  return NextResponse.json({ ok: true });
}
