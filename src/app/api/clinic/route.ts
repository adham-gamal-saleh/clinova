import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { prisma } from "@/lib/prisma";

const clinicUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  specialty: z.string().min(2).optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().optional(),
  currency: z.string().min(1).max(10).optional(),
  slotDurationMinutes: z.number().int().min(10).max(120).optional(),
  workingHoursJson: z.string().optional(),
  aiTone: z.enum(["egyptian_friendly", "gulf_formal", "msa"]).optional(),
  aiInstructions: z.string().max(2000).optional(),
  aiEnabled: z.boolean().optional(),
  whatsappPhoneNumberId: z.string().nullable().optional(),
  whatsappAccessToken: z.string().nullable().optional(),
  whatsappVerifyToken: z.string().nullable().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const clinic = await prisma.clinic.findUnique({
    where: { id: session.clinicId },
  });
  if (!clinic) {
    return NextResponse.json({ error: "العيادة غير موجودة" }, { status: 404 });
  }

  const { whatsappAccessToken, ...safeClinic } = clinic;
  return NextResponse.json({
    clinic: {
      ...safeClinic,
      hasWhatsappAccessToken: Boolean(whatsappAccessToken),
    },
  });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  if (!isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "تعديل الإعدادات متاح لمديري العيادة فقط" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = clinicUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const data = { ...parsed.data };
    // Preserve existing token if caller sent empty string or omitted it
    if (data.whatsappAccessToken === "" || data.whatsappAccessToken === undefined) {
      delete data.whatsappAccessToken;
    }

    const updated = await prisma.clinic.update({
      where: { id: session.clinicId },
      data,
    });

    const { whatsappAccessToken, ...safeClinic } = updated;
    return NextResponse.json({
      clinic: {
        ...safeClinic,
        hasWhatsappAccessToken: Boolean(whatsappAccessToken),
      },
    });
  } catch (error) {
    console.error("Clinic update error:", error);
    return NextResponse.json(
      { error: "تعذر تحديث إعدادات العيادة" },
      { status: 500 }
    );
  }
}
