import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  signSessionToken,
  setSessionCookie,
} from "@/lib/auth";
import { DEFAULT_WEEKLY_SCHEDULE } from "@/lib/schedule";

const registerSchema = z.object({
  clinicName: z.string().min(2, "اسم العيادة مطلوب"),
  specialty: z.string().min(2).default("عيادة طبية متخصصة"),
  city: z.string().min(2).default("القاهرة"),
  phone: z.string().optional(),
  name: z.string().min(2, "الاسم مطلوب"),
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

function buildSlug(name: string): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${ascii || "clinic"}-${suffix}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const { clinicName, specialty, city, phone, name, email, password } =
      parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (existingUser) {
      return NextResponse.json(
        { error: "هذا البريد الإلكتروني مسجل بالفعل" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const result = await prisma.$transaction(async (tx) => {
      const clinic = await tx.clinic.create({
        data: {
          name: clinicName,
          slug: buildSlug(clinicName),
          specialty,
          city,
          phone: phone ?? null,
          workingHoursJson: JSON.stringify(DEFAULT_WEEKLY_SCHEDULE),
          whatsappVerifyToken: `clinova-${Math.random().toString(36).slice(2, 10)}`,
        },
      });

      const user = await tx.user.create({
        data: {
          clinicId: clinic.id,
          name,
          email: email.toLowerCase(),
          passwordHash,
          role: "owner",
        },
      });

      const defaultDoctor = await tx.doctor.create({
        data: {
          clinicId: clinic.id,
          name,
          specialty,
        },
      });

      await tx.service.create({
        data: {
          clinicId: clinic.id,
          doctorId: defaultDoctor.id,
          name: "كشف واستشارة",
          description: "كشف طبي أولي",
          price: 400,
          durationMinutes: 30,
        },
      });

      return { clinic, user };
    });

    const token = await signSessionToken({
      userId: result.user.id,
      clinicId: result.clinic.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role,
    });
    await setSessionCookie(token);

    return NextResponse.json(
      {
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          role: result.user.role,
          clinicId: result.clinic.id,
        },
        clinic: result.clinic,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء إنشاء الحساب" },
      { status: 500 }
    );
  }
}
