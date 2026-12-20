import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatArabicDateTime } from "@/lib/schedule";
import { sendWhatsAppCloudMessage } from "@/lib/whatsapp";

/**
 * Send upcoming 24h and 3h appointment reminders.
 * Callable either by a scheduled cron job (CRON_SECRET) or manually by a logged-in clinic owner.
 */
async function runReminders(clinicFilterId?: string) {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 3600_000);
  const in3h = new Date(now.getTime() + 3 * 3600_000);

  const whereBase = clinicFilterId ? { clinicId: clinicFilterId } : {};

  const candidates24h = await prisma.appointment.findMany({
    where: {
      ...whereBase,
      status: "confirmed",
      reminder24hSent: false,
      startTime: { gt: in3h, lte: in24h },
    },
    include: { clinic: true, patient: true, doctor: true },
  });

  const candidates3h = await prisma.appointment.findMany({
    where: {
      ...whereBase,
      status: "confirmed",
      reminder3hSent: false,
      startTime: { gt: now, lte: in3h },
    },
    include: { clinic: true, patient: true, doctor: true },
  });

  let sentCount = 0;

  async function dispatchReminder(
    appt: (typeof candidates24h)[number],
    kind: "24h" | "3h"
  ) {
    const label = kind === "24h" ? "خلال 24 ساعة" : "بعد 3 ساعات تقريباً";
    const text =
      `تذكير بموعدك في ${appt.clinic.name} ⏰\n` +
      `أهلاً ${appt.patient.name}، نذكرك بموعدك ${label}:\n` +
      `📅 ${formatArabicDateTime(appt.startTime)}\n` +
      `👨‍⚕️ ${appt.doctor.name}\n` +
      `في حال الرغبة في التعديل أو الإلغاء، أرسل لنا هنا.`;

    if (
      appt.clinic.whatsappPhoneNumberId &&
      appt.clinic.whatsappAccessToken
    ) {
      await sendWhatsAppCloudMessage({
        phoneNumberId: appt.clinic.whatsappPhoneNumberId,
        accessToken: appt.clinic.whatsappAccessToken,
        toPhone: appt.patient.phone,
        text,
      });
    }

    const conversation = await prisma.conversation.findUnique({
      where: {
        clinicId_patientId: {
          clinicId: appt.clinicId,
          patientId: appt.patientId,
        },
      },
    });
    if (conversation) {
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          sender: "ai",
          content: text,
          metadataJson: JSON.stringify({ reminder: kind }),
        },
      });
    }

    await prisma.appointment.update({
      where: { id: appt.id },
      data:
        kind === "24h" ? { reminder24hSent: true } : { reminder3hSent: true },
    });
    sentCount++;
  }

  for (const appt of candidates24h) {
    await dispatchReminder(appt, "24h");
  }
  for (const appt of candidates3h) {
    await dispatchReminder(appt, "3h");
  }

  return {
    ok: true,
    sentCount,
    checked24h: candidates24h.length,
    checked3h: candidates3h.length,
  };
}

export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    const result = await runReminders();
    return NextResponse.json(result);
  }

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const result = await runReminders(session.clinicId);
  return NextResponse.json(result);
}
