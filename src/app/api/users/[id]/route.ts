import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ASSIGNABLE_ROLES, isAdminRole } from "@/lib/roles";

const updateUserSchema = z.object({
  name: z.string().trim().min(2, "الاسم مطلوب").max(100).optional(),
  role: z.enum(ASSIGNABLE_ROLES).optional(),
  password: z
    .string()
    .min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل")
    .optional(),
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
      { error: "هذه العملية متاحة لمديري العيادة فقط" },
      { status: 403 }
    );
  }

  const { id } = await params;
  const target = await prisma.user.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!target) {
    return NextResponse.json(
      { error: "المستخدم غير موجود" },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const data: { name?: string; role?: string; passwordHash?: string } = {};

    if (parsed.data.name !== undefined) data.name = parsed.data.name;

    if (parsed.data.role && parsed.data.role !== target.role) {
      if (target.id === session.userId) {
        return NextResponse.json(
          { error: "لا يمكنك تغيير دورك الحالي" },
          { status: 400 }
        );
      }
      if (
        (target.role === "owner" || parsed.data.role === "owner") &&
        session.role !== "owner"
      ) {
        return NextResponse.json(
          { error: "فقط مالك الحساب يمكنه تعديل صلاحيات المالك" },
          { status: 403 }
        );
      }
      if (target.role === "owner") {
        const ownersCount = await prisma.user.count({
          where: { clinicId: session.clinicId, role: "owner" },
        });
        if (ownersCount <= 1) {
          return NextResponse.json(
            { error: "لا يمكن إزالة آخر مالك للعيادة" },
            { status: 400 }
          );
        }
      }
      data.role = parsed.data.role;
    }

    if (parsed.data.password) {
      data.passwordHash = await hashPassword(parsed.data.password);
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Update user error:", error);
    return NextResponse.json(
      { error: "تعذر تحديث المستخدم" },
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
  if (!isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "هذه العملية متاحة لمديري العيادة فقط" },
      { status: 403 }
    );
  }

  const { id } = await params;
  const target = await prisma.user.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!target) {
    return NextResponse.json(
      { error: "المستخدم غير موجود" },
      { status: 404 }
    );
  }

  if (target.id === session.userId) {
    return NextResponse.json(
      { error: "لا يمكنك حذف حسابك الحالي" },
      { status: 400 }
    );
  }

  if (target.role === "owner") {
    if (session.role !== "owner") {
      return NextResponse.json(
        { error: "فقط مالك الحساب يمكنه حذف مالك آخر" },
        { status: 403 }
      );
    }
    const ownersCount = await prisma.user.count({
      where: { clinicId: session.clinicId, role: "owner" },
    });
    if (ownersCount <= 1) {
      return NextResponse.json(
        { error: "لا يمكن حذف آخر مالك للعيادة" },
        { status: 400 }
      );
    }
  }

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
