import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { processIncomingPatientMessage } from "@/lib/ai-agent";

const TEST_PHONE = "201077778888";

describe("AI booking end-to-end database integration", () => {
  afterAll(async () => {
    const clinic = await prisma.clinic.findUnique({
      where: { slug: "al-nour-clinic" },
    });
    if (clinic) {
      const patient = await prisma.patient.findUnique({
        where: { clinicId_phone: { clinicId: clinic.id, phone: TEST_PHONE } },
      });
      if (patient) {
        await prisma.appointment.deleteMany({
          where: { clinicId: clinic.id, patientId: patient.id },
        });
        await prisma.conversation.deleteMany({
          where: { clinicId: clinic.id, patientId: patient.id },
        });
        await prisma.patient.delete({ where: { id: patient.id } });
      }
    }
    await prisma.$disconnect();
  });

  it("answers price inquiry and books then cancels an appointment in SQLite", async () => {
    const clinic = await prisma.clinic.findUnique({
      where: { slug: "al-nour-clinic" },
    });
    expect(clinic).not.toBeNull();
    if (!clinic) return;

    // 1. Ask about prices
    const priceRes = await processIncomingPatientMessage({
      clinicId: clinic.id,
      patientName: "مريض اختبار",
      patientPhone: TEST_PHONE,
      messageText: "بكام سعر الكشف؟",
      channel: "simulator",
    });
    expect(priceRes.reply).toContain("450");

    // 2. Find a future Saturday/weekday date that is not Friday
    const target = new Date();
    target.setDate(target.getDate() + 3);
    if (target.getDay() === 5) {
      target.setDate(target.getDate() + 1);
    }
    const yyyy = target.getFullYear();
    const mm = String(target.getMonth() + 1).padStart(2, "0");
    const dd = String(target.getDate()).padStart(2, "0");
    const isoDate = `${yyyy}-${mm}-${dd}`;

    // 3. Book at 15:00
    const bookRes = await processIncomingPatientMessage({
      clinicId: clinic.id,
      patientName: "مريض اختبار",
      patientPhone: TEST_PHONE,
      messageText: `احجزلي يوم ${isoDate} الساعة 3 العصر`,
      channel: "simulator",
    });
    expect(bookRes.action.type).toBe("booked");
    expect(bookRes.action.appointmentId).toBeTruthy();

    // 4. Cancel the booked appointment
    const cancelRes = await processIncomingPatientMessage({
      clinicId: clinic.id,
      patientName: "مريض اختبار",
      patientPhone: TEST_PHONE,
      messageText: "عاوز ألغي موعدي",
      channel: "simulator",
    });
    expect(cancelRes.action.type).toBe("cancelled");
  });
});
