import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const contactSchema = z.object({
  name: z.string().trim().min(2, "اكتب الاسم بالكامل").max(100),
  phone: z.string().trim().min(8, "رقم الهاتف غير صحيح").max(25),
  specialty: z.string().trim().max(80).nullable().optional(),
  message: z.string().trim().min(5, "اكتب رسالتك بشكل أوضح").max(1000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "راجع البيانات المدخلة" },
        { status: 400 }
      );
    }

    await prisma.contactMessage.create({
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        specialty: parsed.data.specialty || null,
        message: parsed.data.message,
      },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Contact message error:", error);
    return NextResponse.json(
      { error: "تعذر إرسال الرسالة حالياً" },
      { status: 500 }
    );
  }
}
