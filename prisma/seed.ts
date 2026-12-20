import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_WEEKLY_SCHEDULE } from "../src/lib/schedule";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Clinova@1234";

function atTime(date: Date, hours: number, minutes = 0) {
  const d = new Date(date);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

function addDays(base: Date, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function nextOpenDay(base: Date) {
  const d = new Date(base);
  while (d.getDay() === 5) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

async function main() {
  const existing = await prisma.clinic.findUnique({
    where: { slug: "al-nour-clinic" },
  });

  if (existing) {
    console.log("Demo clinic already seeded:", existing.name);
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const clinic = await prisma.clinic.create({
    data: {
      name: "عيادة النور التخصصية",
      slug: "al-nour-clinic",
      specialty: "جلدية وتجميل وليزر",
      phone: "01001234567",
      address: "شارع عباس العقاد، برج الأطباء، الدور الرابع، مدينة نصر",
      city: "القاهرة",
      currency: "EGP",
      slotDurationMinutes: 30,
      workingHoursJson: JSON.stringify(DEFAULT_WEEKLY_SCHEDULE),
      aiTone: "egyptian_friendly",
      aiInstructions:
        "رحب بالمريض بلهجة مصرية مهذبة، جاوب عن الأسعار بدقة من قائمة الخدمات فقط، واسأل عن اليوم والساعة المناسبة قبل تأكيد الحجز.",
      aiEnabled: true,
      whatsappVerifyToken: "clinova-verify-demo-token",
      plan: "pro",
    },
  });

  await prisma.user.createMany({
    data: [
      {
        clinicId: clinic.id,
        name: "د. أحمد محمود",
        email: "demo@clinova.ai",
        passwordHash,
        role: "owner",
      },
      {
        clinicId: clinic.id,
        name: "منى حسن",
        email: "admin@clinova.ai",
        passwordHash,
        role: "admin",
      },
      {
        clinicId: clinic.id,
        name: "خالد سمير",
        email: "reception@clinova.ai",
        passwordHash,
        role: "receptionist",
      },
    ],
  });

  const drSara = await prisma.doctor.create({
    data: {
      clinicId: clinic.id,
      name: "د. سارة العشري",
      specialty: "استشاري الأمراض الجلدية والتجميل",
      bio: "خبرة 12 عاماً في علاجات البشرة والتجميل غير الجراحي",
    },
  });

  const drKarim = await prisma.doctor.create({
    data: {
      clinicId: clinic.id,
      name: "د. كريم منصور",
      specialty: "أخصائي الليزر والعناية بالبشرة",
      bio: "متخصص في جلسات الليزر وتقشير البشرة الطبي",
    },
  });

  const drHala = await prisma.doctor.create({
    data: {
      clinicId: clinic.id,
      name: "د. هالة سمير",
      specialty: "استشاري علاج الشعر والتجميل الطبي",
      bio: "متخصصة في علاج تساقط الشعر والبلازما والفيلر",
    },
  });

  const svcConsult = await prisma.service.create({
    data: {
      clinicId: clinic.id,
      doctorId: drSara.id,
      name: "كشف جلدية وتجميل",
      description: "فحص شامل للبشرة والشعر مع خطة علاجية متكاملة",
      price: 450,
      durationMinutes: 30,
    },
  });

  const svcLaser = await prisma.service.create({
    data: {
      clinicId: clinic.id,
      doctorId: drKarim.id,
      name: "جلسة ليزر إزالة شعر",
      description: "جلسة ليزر حديثة بدون ألم للمنطقة المحددة",
      price: 700,
      durationMinutes: 30,
    },
  });

  const svcPrp = await prisma.service.create({
    data: {
      clinicId: clinic.id,
      doctorId: drSara.id,
      name: "جلسة نضارة وبلازما (PRP)",
      description: "تغذية عميقة للبشرة وتحفيز الكولاجين الطبيعي",
      price: 1300,
      durationMinutes: 45,
    },
  });

  const svcFollow = await prisma.service.create({
    data: {
      clinicId: clinic.id,
      doctorId: drSara.id,
      name: "استشارة متابعة",
      description: "متابعة الخطة العلاجية خلال 14 يوم من الكشف",
      price: 200,
      durationMinutes: 20,
    },
  });

  const svcHair = await prisma.service.create({
    data: {
      clinicId: clinic.id,
      doctorId: drHala.id,
      name: "جلسة علاج تساقط الشعر",
      description: "جلسة علاجية متخصصة لفروة الرأس مع خطة متابعة",
      price: 850,
      durationMinutes: 45,
    },
  });

  const now = new Date();

  const patientSeeds = [
    { name: "منى عادل", phone: "201011223344", notes: "حساسية من البنسلين" },
    { name: "يوسف حسن", phone: "201122334455", notes: null },
    { name: "سلمى حسام", phone: "201099887766", notes: "تفضل المواعيد المسائية" },
    { name: "كريم نبيل", phone: "201055667788", notes: null },
    { name: "نورهان طارق", phone: "201233445566", notes: "متابعة بعد جلسة الليزر" },
    { name: "أحمد الشناوي", phone: "201011112222", notes: null },
    { name: "ليلى إبراهيم", phone: "201144556677", notes: "بشرة حساسة" },
    { name: "عمر خالد", phone: "201088776655", notes: null },
    { name: "هند مصطفى", phone: "201277889900", notes: null },
    { name: "طارق زكي", phone: "201066554433", notes: "يفضل التواصل عبر واتساب" },
    { name: "ريم عادل", phone: "201099001122", notes: null },
    { name: "محمود سعيد", phone: "201155443322", notes: null },
  ];

  const patients: { id: string; name: string; phone: string }[] = [];
  for (let i = 0; i < patientSeeds.length; i++) {
    const createdAt = new Date(
      now.getFullYear(),
      now.getMonth() - (i % 6),
      Math.min(28, 3 + i * 2),
      11,
      0,
      0
    );
    const patient = await prisma.patient.create({
      data: {
        clinicId: clinic.id,
        name: patientSeeds[i].name,
        phone: patientSeeds[i].phone,
        notes: patientSeeds[i].notes,
        createdAt,
        updatedAt: createdAt,
      },
    });
    patients.push(patient);
  }

  const doctors = [drSara, drKarim, drHala];
  const services = [svcConsult, svcLaser, svcPrp, svcFollow, svcHair];
  const sources = ["whatsapp_ai", "website", "dashboard", "whatsapp_ai"];

  type AppointmentSeed = {
    clinicId: string;
    patientId: string;
    doctorId: string;
    serviceId: string;
    startTime: Date;
    endTime: Date;
    status: string;
    source: string;
    notes?: string | null;
    createdAt?: Date;
  };

  const appointmentData: AppointmentSeed[] = [];

  function pushAppointment(
    day: Date,
    hour: number,
    minute: number,
    patientIdx: number,
    doctorIdx: number,
    serviceIdx: number,
    status: string,
    source: string,
    notes?: string | null
  ) {
    const start = atTime(day, hour, minute);
    const svc = services[serviceIdx];
    appointmentData.push({
      clinicId: clinic.id,
      patientId: patients[patientIdx].id,
      doctorId: doctors[doctorIdx].id,
      serviceId: svc.id,
      startTime: start,
      endTime: new Date(start.getTime() + svc.durationMinutes * 60_000),
      status,
      source,
      notes: notes ?? null,
      createdAt: new Date(start.getTime() - (1 + (patientIdx % 3)) * 86_400_000),
    });
  }

  // Historical completed appointments across the last 5 months (for reports/revenue)
  for (let m = 1; m <= 5; m++) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - m, 1, 12, 0, 0);
    const count = 4 + ((5 - m) % 3); // 4..6 per month
    for (let k = 0; k < count; k++) {
      const day = new Date(monthDate);
      day.setDate(4 + k * 4);
      if (day.getDay() === 5) day.setDate(day.getDate() + 1);
      const hour = 13 + (k % 5);
      pushAppointment(
        day,
        hour,
        (k % 2) * 30,
        (m * 3 + k) % patients.length,
        k % doctors.length,
        (m + k) % services.length,
        "completed",
        sources[(m + k) % sources.length]
      );
    }
    // One cancelled and one no_show per month
    const cancelDay = addDays(monthDate, 20);
    if (cancelDay.getDay() === 5) cancelDay.setDate(cancelDay.getDate() + 1);
    pushAppointment(
      cancelDay,
      16,
      0,
      (m * 2) % patients.length,
      m % doctors.length,
      m % services.length,
      "cancelled",
      "website"
    );
    const noShowDay = addDays(monthDate, 24);
    if (noShowDay.getDay() === 5) noShowDay.setDate(noShowDay.getDate() + 1);
    pushAppointment(
      noShowDay,
      17,
      0,
      (m * 4 + 1) % patients.length,
      (m + 1) % doctors.length,
      (m + 2) % services.length,
      "no_show",
      "whatsapp_ai"
    );
  }

  // Today's appointments
  pushAppointment(now, 18, 0, 3, 0, 0, "confirmed", "whatsapp_ai", "حجز تلقائي عبر وكيل واتساب الذكي");
  pushAppointment(now, 19, 0, 4, 2, 4, "pending", "website", "بانتظار تأكيد الاستقبال");

  // Upcoming appointments
  const tomorrow = nextOpenDay(addDays(now, 1));
  pushAppointment(tomorrow, 14, 0, 0, 0, 0, "confirmed", "whatsapp_ai", "حجز تلقائي عبر وكيل واتساب الذكي");
  pushAppointment(tomorrow, 16, 30, 1, 1, 1, "confirmed", "whatsapp_ai", "استفسار عن جلسة ليزر وتم تأكيد الموعد");

  const dayAfter = nextOpenDay(addDays(now, 2));
  pushAppointment(dayAfter, 13, 30, 5, 1, 1, "pending", "website", null);

  const thirdDay = nextOpenDay(addDays(now, 3));
  pushAppointment(thirdDay, 17, 0, 6, 0, 2, "confirmed", "dashboard", "حجز هاتفي");
  pushAppointment(thirdDay, 18, 0, 7, 2, 0, "confirmed", "website", null);

  const fourthDay = nextOpenDay(addDays(now, 4));
  pushAppointment(fourthDay, 15, 0, 8, 1, 1, "confirmed", "whatsapp_ai", null);

  await prisma.appointment.createMany({ data: appointmentData });

  // Conversations
  const conv1 = await prisma.conversation.create({
    data: {
      clinicId: clinic.id,
      patientId: patients[0].id,
      channel: "whatsapp",
      status: "bot_active",
      unreadCount: 0,
      lastMessageAt: new Date(now.getTime() - 2 * 3_600_000),
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: conv1.id,
        sender: "patient",
        content: "مساء الخير، كنت عاوزة أعرف سعر كشف الجلدية ومواعيد بكرة",
        createdAt: new Date(now.getTime() - 2.2 * 3_600_000),
      },
      {
        conversationId: conv1.id,
        sender: "ai",
        content:
          "مساء النور يا فندم 🌸 أهلاً بك في عيادة النور التخصصية.\nسعر كشف الجلدية والتجميل مع د. سارة العشري 450 ج.م.\nالمواعيد المتاحة بكرة من 12:00 ظهراً حتى 10:00 مساءً. تحبي نحجزلك الساعة كام؟",
        createdAt: new Date(now.getTime() - 2.1 * 3_600_000),
      },
      {
        conversationId: conv1.id,
        sender: "patient",
        content: "الساعة 2 الظهر مناسبة جداً، اسمي منى عادل",
        createdAt: new Date(now.getTime() - 2.05 * 3_600_000),
      },
      {
        conversationId: conv1.id,
        sender: "ai",
        content:
          "تم تأكيد حجزك يا أستاذة منى ✅\n📅 الموعد: غداً الساعة 2:00 م\n👩‍⚕️ الطبيبة: د. سارة العشري\n📍 العنوان: شارع عباس العقاد، برج الأطباء، مدينة نصر\nهنبعتلك رسالة تذكير قبل الموعد!",
        createdAt: new Date(now.getTime() - 2 * 3_600_000),
      },
    ],
  });

  const conv2 = await prisma.conversation.create({
    data: {
      clinicId: clinic.id,
      patientId: patients[1].id,
      channel: "whatsapp",
      status: "bot_active",
      unreadCount: 1,
      lastMessageAt: new Date(now.getTime() - 40 * 60_000),
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: conv2.id,
        sender: "patient",
        content: "لو سمحت في جلسات ليزر عندكم؟ وسعرها كام؟",
        createdAt: new Date(now.getTime() - 50 * 60_000),
      },
      {
        conversationId: conv2.id,
        sender: "ai",
        content:
          "أهلاً بحضرتك يا أستاذ يوسف! أيوة متاح جلسات ليزر إزالة شعر مع د. كريم منصور بسعر 700 ج.م. تحب نحجزلك موعد؟",
        createdAt: new Date(now.getTime() - 40 * 60_000),
      },
    ],
  });

  const conv3 = await prisma.conversation.create({
    data: {
      clinicId: clinic.id,
      patientId: patients[2].id,
      channel: "whatsapp",
      status: "human_takeover",
      unreadCount: 1,
      lastMessageAt: new Date(now.getTime() - 15 * 60_000),
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: conv3.id,
        sender: "patient",
        content: "عندكم جلسة علاج تساقط الشعر؟ ومين الطبيبة المتخصصة؟",
        createdAt: new Date(now.getTime() - 25 * 60_000),
      },
      {
        conversationId: conv3.id,
        sender: "ai",
        content:
          "أهلاً بك في عيادة النور التخصصية! متاح لدينا جلسة علاج تساقط الشعر مع د. هالة سمير بسعر 850 ج.م. تحبي نحجزلك موعد؟",
        createdAt: new Date(now.getTime() - 23 * 60_000),
      },
      {
        conversationId: conv3.id,
        sender: "patient",
        content: "ممكن أعرف تفاصيل أكتر عن الجلسة وكم جلسة أحتاج؟",
        createdAt: new Date(now.getTime() - 15 * 60_000),
      },
    ],
  });

  console.log("Seed completed successfully for clinic:", clinic.name);
  console.log("Demo accounts:");
  console.log(`  Owner:        demo@clinova.ai / ${DEMO_PASSWORD}`);
  console.log(`  Admin:        admin@clinova.ai / ${DEMO_PASSWORD}`);
  console.log(`  Receptionist: reception@clinova.ai / ${DEMO_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
