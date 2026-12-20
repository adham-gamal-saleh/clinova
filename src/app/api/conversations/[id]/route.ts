import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patchSchema = z.object({
  status: z.enum(["bot_active", "human_takeover", "closed"]),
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
  const existing = await prisma.conversation.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!existing) {
    return NextResponse.json({ error: "المحادثة غير موجودة" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const conversation = await prisma.conversation.update({
    where: { id },
    data: { status: parsed.data.status },
  });

  return NextResponse.json({ conversation });
}
