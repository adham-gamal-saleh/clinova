import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppCloudMessage } from "@/lib/whatsapp";

const sendSchema = z.object({
  content: z.string().min(1, "نص الرسالة مطلوب"),
  takeover: z.boolean().optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  const conversation = await prisma.conversation.findFirst({
    where: { id, clinicId: session.clinicId },
    include: {
      patient: true,
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!conversation) {
    return NextResponse.json({ error: "المحادثة غير موجودة" }, { status: 404 });
  }

  if (conversation.unreadCount > 0) {
    await prisma.conversation.update({
      where: { id },
      data: { unreadCount: 0 },
    });
  }

  return NextResponse.json({ conversation });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  const conversation = await prisma.conversation.findFirst({
    where: { id, clinicId: session.clinicId },
    include: { patient: true, clinic: true },
  });

  if (!conversation) {
    return NextResponse.json({ error: "المحادثة غير موجودة" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const message = await prisma.message.create({
    data: {
      conversationId: id,
      sender: "staff",
      content: parsed.data.content,
    },
  });

  await prisma.conversation.update({
    where: { id },
    data: {
      lastMessageAt: new Date(),
      unreadCount: 0,
      status: parsed.data.takeover ? "human_takeover" : conversation.status,
    },
  });

  let whatsappResult: { ok: boolean; error?: string } | null = null;
  if (
    conversation.channel === "whatsapp" &&
    conversation.clinic.whatsappPhoneNumberId &&
    conversation.clinic.whatsappAccessToken
  ) {
    whatsappResult = await sendWhatsAppCloudMessage({
      phoneNumberId: conversation.clinic.whatsappPhoneNumberId,
      accessToken: conversation.clinic.whatsappAccessToken,
      toPhone: conversation.patient.phone,
      text: parsed.data.content,
    });
  }

  return NextResponse.json({ message, whatsappResult }, { status: 201 });
}
