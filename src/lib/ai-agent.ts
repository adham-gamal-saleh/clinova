import { prisma } from "@/lib/prisma";
import {
  createClinicBooking,
  queryAvailableSlots,
} from "@/lib/booking-service";
import {
  formatArabicDateTime,
  formatDateYYYYMMDD,
  parseWeeklySchedule,
  WEEKDAY_ARABIC_LABELS,
  WeekdayKey,
} from "@/lib/schedule";

export interface AgentActionSummary {
  type: "booked" | "cancelled" | "checked_slots" | "none";
  appointmentId?: string;
  details?: string;
}

export interface AgentReplyResult {
  reply: string;
  action: AgentActionSummary;
  engine: "gemini" | "openai" | "builtin";
}

interface ClinicContext {
  id: string;
  name: string;
  specialty: string;
  phone: string | null;
  address: string | null;
  city: string;
  currency: string;
  slotDurationMinutes: number;
  workingHoursJson: string;
  aiTone: string;
  aiInstructions: string;
  doctors: Array<{ id: string; name: string; specialty: string }>;
  services: Array<{
    id: string;
    name: string;
    price: number;
    durationMinutes: number;
    doctorId: string | null;
  }>;
}

function getToneDirective(tone: string): string {
  switch (tone) {
    case "gulf_formal":
      return "تحدث باللهجة الخليجية المهذبة والراقية (مثل: حياك الله، أبشر، طال عمرك).";
    case "msa":
      return "تحدث باللغة العربية الفصحى الواضحة والودودة.";
    default:
      return "تحدث باللهجة المصرية الودودة والمهذبة (مثل: أهلاً بحضرتك، يا فندم، تحت أمرك).";
  }
}

function buildScheduleText(workingHoursJson: string): string {
  const schedule = parseWeeklySchedule(workingHoursJson);
  const keys: WeekdayKey[] = ["sat", "sun", "mon", "tue", "wed", "thu", "fri"];
  return keys
    .map((k) => {
      const d = schedule[k];
      const label = WEEKDAY_ARABIC_LABELS[k];
      return d.enabled ? `${label}: ${d.open} - ${d.close}` : `${label}: إجازة`;
    })
    .join(" | ");
}

function findDoctorMatch(
  clinic: ClinicContext,
  query?: string | null
): { id: string; name: string } | null {
  if (clinic.doctors.length === 0) return null;
  if (!query) return clinic.doctors[0];
  const q = query.trim().toLowerCase();
  const byId = clinic.doctors.find((d) => d.id === query);
  if (byId) return byId;
  const byName = clinic.doctors.find(
    (d) =>
      d.name.toLowerCase().includes(q) ||
      d.specialty.toLowerCase().includes(q)
  );
  return byName ?? clinic.doctors[0];
}

function findServiceMatch(
  clinic: ClinicContext,
  query?: string | null
): { id: string; name: string; price: number; doctorId: string | null } | null {
  if (clinic.services.length === 0) return null;
  if (!query) return null;
  const q = query.trim().toLowerCase();
  const byId = clinic.services.find((s) => s.id === query);
  if (byId) return byId;
  return (
    clinic.services.find((s) => s.name.toLowerCase().includes(q)) ?? null
  );
}

/**
 * Execute an AI tool call safely against the clinic's database.
 */
async function executeToolCall(params: {
  toolName: string;
  args: Record<string, unknown>;
  clinic: ClinicContext;
  patientName: string;
  patientPhone: string;
  source: "whatsapp_ai" | "simulator";
}): Promise<{ output: Record<string, unknown>; action: AgentActionSummary }> {
  const { toolName, args, clinic, patientName, patientPhone, source } = params;

  if (toolName === "check_available_slots") {
    const dateStr =
      typeof args.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.date)
        ? args.date
        : formatDateYYYYMMDD(new Date(Date.now() + 24 * 3600_000));
    const doctor = findDoctorMatch(
      clinic,
      typeof args.doctorName === "string" ? args.doctorName : null
    );
    if (!doctor) {
      return {
        output: { available: false, reason: "لا يوجد أطباء مسجلين حالياً" },
        action: { type: "checked_slots" },
      };
    }

    const slots = await queryAvailableSlots({
      clinicId: clinic.id,
      doctorId: doctor.id,
      dateStr,
    });

    return {
      output: {
        date: dateStr,
        doctor: doctor.name,
        availableCount: slots.length,
        slots: slots.slice(0, 12).map((s) => ({
          time24: s.label,
          timeArabic: s.arabicLabel,
        })),
      },
      action: { type: "checked_slots", details: `${dateStr} (${slots.length})` },
    };
  }

  if (toolName === "book_appointment") {
    const dateStr = typeof args.date === "string" ? args.date : "";
    const timeStr = typeof args.time24 === "string" ? args.time24 : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) {
      return {
        output: {
          success: false,
          error: "صيغة التاريخ أو الوقت غير مكتملة (YYYY-MM-DD و HH:MM)",
        },
        action: { type: "none" },
      };
    }

    const service = findServiceMatch(
      clinic,
      typeof args.serviceName === "string" ? args.serviceName : null
    );
    const doctor =
      findDoctorMatch(
        clinic,
        typeof args.doctorName === "string"
          ? args.doctorName
          : service?.doctorId
      ) ?? clinic.doctors[0];

    if (!doctor) {
      return {
        output: { success: false, error: "لا يوجد طبيب متاح" },
        action: { type: "none" },
      };
    }

    const [y, m, d] = dateStr.split("-").map(Number);
    const [hh, mm] = timeStr.split(":").map(Number);
    const startTime = new Date(y, m - 1, d, hh, mm, 0, 0);

    try {
      const resolvedName =
        typeof args.patientName === "string" && args.patientName.trim().length >= 2
          ? args.patientName.trim()
          : patientName;

      const appointment = await createClinicBooking({
        clinicId: clinic.id,
        patientName: resolvedName,
        patientPhone,
        doctorId: doctor.id,
        serviceId: service?.id ?? null,
        startTime,
        source,
        notes: "تم الحجز تلقائياً بواسطة المساعد الذكي",
      });

      return {
        output: {
          success: true,
          appointmentId: appointment.id,
          patientName: appointment.patient.name,
          doctorName: appointment.doctor.name,
          serviceName: appointment.service?.name ?? "كشف",
          when: formatArabicDateTime(appointment.startTime),
        },
        action: {
          type: "booked",
          appointmentId: appointment.id,
          details: formatArabicDateTime(appointment.startTime),
        },
      };
    } catch (err) {
      return {
        output: {
          success: false,
          error: err instanceof Error ? err.message : "تعذر الحجز",
        },
        action: { type: "none" },
      };
    }
  }

  if (toolName === "cancel_latest_appointment") {
    const patient = await prisma.patient.findUnique({
      where: {
        clinicId_phone: { clinicId: clinic.id, phone: patientPhone },
      },
    });
    if (!patient) {
      return {
        output: { success: false, error: "لا توجد حجوزات مسجلة لهذا الرقم" },
        action: { type: "none" },
      };
    }

    const upcoming = await prisma.appointment.findFirst({
      where: {
        clinicId: clinic.id,
        patientId: patient.id,
        status: { in: ["confirmed", "pending"] },
        startTime: { gte: new Date() },
      },
      orderBy: { startTime: "asc" },
    });

    if (!upcoming) {
      return {
        output: { success: false, error: "لا توجد مواعيد قادمة لإلغائها" },
        action: { type: "none" },
      };
    }

    await prisma.appointment.update({
      where: { id: upcoming.id },
      data: { status: "cancelled" },
    });

    return {
      output: {
        success: true,
        cancelledAppointmentId: upcoming.id,
        when: formatArabicDateTime(upcoming.startTime),
      },
      action: {
        type: "cancelled",
        appointmentId: upcoming.id,
        details: formatArabicDateTime(upcoming.startTime),
      },
    };
  }

  return { output: { error: "Unknown tool" }, action: { type: "none" } };
}

function buildSystemPrompt(clinic: ClinicContext): string {
  const now = new Date();
  const todayStr = formatDateYYYYMMDD(now);
  const tomorrow = new Date(now.getTime() + 24 * 3600_000);
  const tomorrowStr = formatDateYYYYMMDD(tomorrow);

  const doctorsText = clinic.doctors
    .map((d) => `- ${d.name} (${d.specialty})`)
    .join("\n");
  const servicesText = clinic.services
    .map(
      (s) =>
        `- ${s.name}: ${s.price} ${clinic.currency} (${s.durationMinutes} دقيقة)`
    )
    .join("\n");

  return `أنت مساعد استقبال ذكي لـ "${clinic.name}" (${clinic.specialty}).
${getToneDirective(clinic.aiTone)}

معلومات العيادة:
- المدينة: ${clinic.city}
- العنوان: ${clinic.address || "غير محدد"}
- الهاتف: ${clinic.phone || "غير محدد"}
- تاريخ اليوم: ${todayStr} | تاريخ غداً: ${tomorrowStr}
- مواعيد العمل: ${buildScheduleText(clinic.workingHoursJson)}

الأطباء:
${doctorsText || "- لا يوجد"}

الخدمات والأسعار:
${servicesText || "- لا يوجد"}

${clinic.aiInstructions ? `تعليمات إضافية من العيادة:\n${clinic.aiInstructions}\n` : ""}
القواعد الصارمة:
1. لا تخترع أسعاراً أو مواعيد غير موجودة. استخدم دائماً أداة check_available_slots قبل تأكيد أي وقت.
2. لتأكيد الحجز باستخدام book_appointment يجب أن تعرف اسم المريض، التاريخ، والساعة.
3. اجعل ردودك مختصرة ومباشرة ومناسبة لواتساب.`;
}

/**
 * Try answering via Google Gemini REST API with function calling.
 */
async function runGeminiAgent(params: {
  clinic: ClinicContext;
  history: Array<{ sender: string; content: string }>;
  patientName: string;
  patientPhone: string;
  source: "whatsapp_ai" | "simulator";
}): Promise<{ reply: string; action: AgentActionSummary } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const contents: Array<Record<string, unknown>> = params.history
    .slice(-12)
    .map((m) => ({
      role: m.sender === "patient" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

  const tools = [
    {
      functionDeclarations: [
        {
          name: "check_available_slots",
          description:
            "Check open appointment slots for a given date (YYYY-MM-DD).",
          parameters: {
            type: "OBJECT",
            properties: {
              date: { type: "STRING", description: "YYYY-MM-DD" },
              doctorName: { type: "STRING" },
            },
            required: ["date"],
          },
        },
        {
          name: "book_appointment",
          description: "Confirm and book an appointment slot.",
          parameters: {
            type: "OBJECT",
            properties: {
              patientName: { type: "STRING" },
              date: { type: "STRING", description: "YYYY-MM-DD" },
              time24: { type: "STRING", description: "HH:MM in 24h format" },
              doctorName: { type: "STRING" },
              serviceName: { type: "STRING" },
            },
            required: ["date", "time24"],
          },
        },
        {
          name: "cancel_latest_appointment",
          description: "Cancel the patient's next upcoming appointment.",
          parameters: { type: "OBJECT", properties: {} },
        },
      ],
    },
  ];

  let lastAction: AgentActionSummary = { type: "none" };

  for (let round = 0; round < 3; round++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemPrompt(params.clinic) }],
        },
        contents,
        tools,
        generationConfig: { temperature: 0.4, maxOutputTokens: 500 },
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string;
            functionCall?: { name: string; args?: Record<string, unknown> };
          }>;
        };
      }>;
    };

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const fnCalls = parts.filter((p) => p.functionCall);
    const textParts = parts
      .map((p) => p.text)
      .filter((t): t is string => Boolean(t));

    if (fnCalls.length === 0) {
      return {
        reply: textParts.join("\n").trim() || "تحت أمرك، كيف أساعدك؟",
        action: lastAction,
      };
    }

    contents.push({ role: "model", parts });

    const responseParts: Array<Record<string, unknown>> = [];
    for (const part of fnCalls) {
      const call = part.functionCall!;
      const toolResult = await executeToolCall({
        toolName: call.name,
        args: call.args ?? {},
        clinic: params.clinic,
        patientName: params.patientName,
        patientPhone: params.patientPhone,
        source: params.source,
      });
      if (toolResult.action.type !== "none") {
        lastAction = toolResult.action;
      }
      responseParts.push({
        functionResponse: {
          name: call.name,
          response: toolResult.output,
        },
      });
    }
    contents.push({ role: "user", parts: responseParts });
  }

  return null;
}

/**
 * Parse Arabic/numeric time expressions like "الساعة 2", "2:30 م", "14:00", "4 العصر".
 */
export function extractTime24FromText(text: string): string | null {
  const normalized = text
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .toLowerCase();

  // Explicit 24h or colon time: 14:30, 2:30 م
  const colonMatch = normalized.match(/(\d{1,2}):(\d{2})\s*(ص|صباحا|صباحاً|م|مساء|مساءً|pm|am|الظهر|العصر|بليل)?/);
  if (colonMatch) {
    let h = Number(colonMatch[1]);
    const m = Number(colonMatch[2]);
    const period = colonMatch[3] || "";
    if (m <= 59 && h <= 23) {
      if (
        (period.includes("م") ||
          period.includes("pm") ||
          period.includes("العصر") ||
          period.includes("بليل") ||
          period.includes("الظهر")) &&
        h < 12
      ) {
        h += 12;
      } else if (!period && h >= 1 && h <= 9) {
        // Clinic hours are typically afternoon/evening
        h += 12;
      }
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }

  // Spoken hour like "الساعة 2" or "الساعه 5 ونص"
  const spokenMatch = normalized.match(
    /(?:الساعة|الساعه|ساعة|ساعه|في|على|الساعه)\s*(\d{1,2})(?:\s*(?:و\s*نص|ونص))?\s*(ص|صباحا|صباحاً|م|مساء|مساءً|الظهر|العصر|المغرب|بليل)?/
  );
  if (spokenMatch) {
    let h = Number(spokenMatch[1]);
    const hasHalf = normalized.includes("ونص") || normalized.includes("و نص");
    const period = spokenMatch[2] || "";
    if (h >= 1 && h <= 23) {
      if (
        (period.includes("م") ||
          period.includes("مساء") ||
          period.includes("العصر") ||
          period.includes("المغرب") ||
          period.includes("بليل") ||
          period.includes("الظهر")) &&
        h < 12
      ) {
        h += 12;
      } else if (!period && h >= 1 && h <= 9) {
        h += 12;
      }
      return `${String(h).padStart(2, "0")}:${hasHalf ? "30" : "00"}`;
    }
  }

  return null;
}

/**
 * Parse requested date from Arabic text ("بكرة", "غدا", "النهاردة", or YYYY-MM-DD).
 */
export function extractDateFromText(text: string, now = new Date()): string {
  const isoMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  const lower = text.toLowerCase();
  const target = new Date(now);

  if (lower.includes("بعد بكرة") || lower.includes("بعد غد")) {
    target.setDate(target.getDate() + 2);
    return formatDateYYYYMMDD(target);
  }
  if (
    lower.includes("بكرة") ||
    lower.includes("بكره") ||
    lower.includes("غدا") ||
    lower.includes("غداً")
  ) {
    target.setDate(target.getDate() + 1);
    return formatDateYYYYMMDD(target);
  }
  if (lower.includes("النهاردة") || lower.includes("النهارده") || lower.includes("اليوم")) {
    return formatDateYYYYMMDD(target);
  }

  // Default to tomorrow if clinic is open tomorrow, else today+2
  target.setDate(target.getDate() + 1);
  return formatDateYYYYMMDD(target);
}

/**
 * Deterministic built-in Arabic clinic booking engine (used when no LLM key is set
 * or if the external API is unreachable).
 */
async function runBuiltinArabicAgent(params: {
  clinic: ClinicContext;
  history: Array<{ sender: string; content: string }>;
  latestText: string;
  patientName: string;
  patientPhone: string;
  source: "whatsapp_ai" | "simulator";
}): Promise<{ reply: string; action: AgentActionSummary }> {
  const { clinic, history, latestText, patientName, patientPhone, source } = params;
  const text = latestText.trim();
  const lower = text.toLowerCase();

  // Extract explicit patient name if provided in message ("اسمي أحمد محمد")
  let resolvedName = patientName;
  const nameMatch = text.match(/(?:اسمي|أنا|انا)\s+([^\n،,0-9]{2,25})/);
  if (nameMatch) {
    const candidate = nameMatch[1].trim();
    if (!candidate.includes("عاوز") && !candidate.includes("محتاج")) {
      resolvedName = candidate;
    }
  }

  // 1. Cancel appointment intent
  if (lower.includes("إلغاء") || lower.includes("الغاء") || lower.includes("الغي") || lower.includes("ألغي")) {
    const cancelRes = await executeToolCall({
      toolName: "cancel_latest_appointment",
      args: {},
      clinic,
      patientName: resolvedName,
      patientPhone,
      source,
    });
    if (cancelRes.output.success) {
      return {
        reply: `تم إلغاء موعدك (${cancelRes.output.when}) بنجاح. لو حابب تحجز موعد جديد في أي وقت أنا موجود تحت أمرك 🌸`,
        action: cancelRes.action,
      };
    }
    return {
      reply: `ملقتش موعد قادم مسجل برقمك لإلغائه. تحب نحجزلك موعد جديد؟`,
      action: { type: "none" },
    };
  }

  // Combined recent patient context to preserve date/service across turns
  const recentPatientText = history
    .filter((m) => m.sender === "patient")
    .slice(-3)
    .map((m) => m.content)
    .join(" ");

  const time24 = extractTime24FromText(text);
  const hasDateKeyword =
    /(بكرة|بكره|غدا|غداً|النهاردة|النهارده|اليوم|بعد بكرة|\d{4}-\d{2}-\d{2})/.test(
      text
    );
  const dateStr = extractDateFromText(
    hasDateKeyword ? text : recentPatientText
  );

  // Match service mentioned now or earlier
  const matchedService =
    clinic.services.find((s) => text.includes(s.name.split(" ")[0])) ??
    clinic.services.find((s) =>
      recentPatientText.includes(s.name.split(" ")[0])
    ) ??
    null;

  // 2. If user specified a time -> try booking directly!
  if (time24) {
    const bookRes = await executeToolCall({
      toolName: "book_appointment",
      args: {
        patientName: resolvedName,
        date: dateStr,
        time24,
        serviceName: matchedService?.name,
        doctorName: matchedService?.doctorId ?? undefined,
      },
      clinic,
      patientName: resolvedName,
      patientPhone,
      source,
    });

    if (bookRes.output.success) {
      return {
        reply:
          `تم تأكيد حجزك في ${clinic.name} ✅\n` +
          `👤 الاسم: ${bookRes.output.patientName}\n` +
          `🩺 الخدمة: ${bookRes.output.serviceName}\n` +
          `👨‍⚕️ الطبيب: ${bookRes.output.doctorName}\n` +
          `📅 الموعد: ${bookRes.output.when}\n` +
          (clinic.address ? `📍 العنوان: ${clinic.address}\n` : "") +
          `هنبعتلك تذكير قبل الموعد بـ 24 ساعة!`,
        action: bookRes.action,
      };
    }

    // Slot unavailable -> show available slots for that day
    const slotsRes = await executeToolCall({
      toolName: "check_available_slots",
      args: { date: dateStr },
      clinic,
      patientName: resolvedName,
      patientPhone,
      source,
    });
    const slots =
      (slotsRes.output.slots as Array<{ timeArabic: string }> | undefined) ?? [];
    if (slots.length > 0) {
      const list = slots
        .slice(0, 6)
        .map((s) => s.timeArabic)
        .join(" ، ");
      return {
        reply: `للأسف الساعة دي غير متاحة (${bookRes.output.error}).\nالمواعيد المتاحة يوم ${dateStr}:\n${list}\nتحب نثبتلك أي ساعة منهم؟`,
        action: slotsRes.action,
      };
    }
    return {
      reply: `عفواً، اليوم ده إجازة أو المواعيد فيه مكتملة. تحب نشوفلك يوم تاني؟`,
      action: { type: "none" },
    };
  }

  // 3. Price / services inquiry
  if (
    lower.includes("سعر") ||
    lower.includes("اسعار") ||
    lower.includes("أسعار") ||
    lower.includes("بكام") ||
    lower.includes("بكأم") ||
    lower.includes("خدمات") ||
    lower.includes("كشف")
  ) {
    const servicesLines = clinic.services
      .map((s) => `• ${s.name}: ${s.price} ${clinic.currency}`)
      .join("\n");
    return {
      reply:
        `أهلاً بحضرتك في ${clinic.name} 🌸\n` +
        `قائمة الخدمات والأسعار الحالية:\n${servicesLines}\n\n` +
        `تحب تحجز موعد؟ ابعتلي اليوم والساعة المناسبة ليك.`,
      action: { type: "none" },
    };
  }

  // 4. Address / working hours inquiry
  if (
    lower.includes("عنوان") ||
    lower.includes("فين") ||
    lower.includes("موقع") ||
    lower.includes("مواعيد العمل") ||
    lower.includes("فاتحين")
  ) {
    return {
      reply:
        `📍 عنوان ${clinic.name}: ${clinic.address || clinic.city}\n` +
        (clinic.phone ? `📞 الهاتف: ${clinic.phone}\n` : "") +
        `🕐 المواعيد: ${buildScheduleText(clinic.workingHoursJson)}\n\n` +
        `تحب أشوفلك المواعيد المتاحة بكرة؟`,
      action: { type: "none" },
    };
  }

  // 5. Availability or booking intent without time yet
  if (
    lower.includes("احجز") ||
    lower.includes("أحجز") ||
    lower.includes("حجز") ||
    lower.includes("موعد") ||
    lower.includes("مواعيد") ||
    lower.includes("متاح") ||
    lower.includes("فاضي") ||
    hasDateKeyword
  ) {
    const slotsRes = await executeToolCall({
      toolName: "check_available_slots",
      args: { date: dateStr },
      clinic,
      patientName: resolvedName,
      patientPhone,
      source,
    });
    const slots =
      (slotsRes.output.slots as Array<{ timeArabic: string }> | undefined) ?? [];

    if (slots.length === 0) {
      return {
        reply: `يوم ${dateStr} إجازة أو مفيش مواعيد متاحة حالياً. تحب نشوفلك اليوم اللي بعده؟`,
        action: slotsRes.action,
      };
    }

    const sample = slots
      .slice(0, 6)
      .map((s) => s.timeArabic)
      .join(" ، ");
    return {
      reply:
        `أهلاً بحضرتك! المواعيد المتاحة ليوم ${dateStr} مع ${slotsRes.output.doctor}:\n` +
        `${sample}\n\n` +
        `اكتبلي الساعة المناسبة ليك (مثلاً: الساعة 3 العصر) واسمك عشان أأكدلك الحجز فوراً ✅`,
      action: slotsRes.action,
    };
  }

  // 6. Friendly greeting / default response
  return {
    reply:
      `أهلاً بك في ${clinic.name} (${clinic.specialty}) 🌸\n` +
      `أنا المساعد الذكي للعيادة. أقدر أساعدك في:\n` +
      `1️⃣ معرفة أسعار الكشف والخدمات\n` +
      `2️⃣ فحص المواعيد المتاحة وحجز موعدك فوراً\n` +
      `3️⃣ معرفة العنوان ومواعيد العمل\n\n` +
      `تحب تسأل عن إيه النهاردة؟`,
    action: { type: "none" },
  };
}

/**
 * Process an incoming patient message, generate an AI reply (with real booking tools),
 * and store the assistant's reply in the conversation.
 */
export async function processIncomingPatientMessage(params: {
  clinicId: string;
  patientName: string;
  patientPhone: string;
  messageText: string;
  channel: "whatsapp" | "simulator";
}): Promise<{
  conversationId: string;
  reply: string;
  action: AgentActionSummary;
  engine: "gemini" | "openai" | "builtin";
  botSkipped?: boolean;
}> {
  const clinic = await prisma.clinic.findUnique({
    where: { id: params.clinicId },
    include: {
      doctors: { where: { active: true } },
      services: { where: { active: true } },
    },
  });

  if (!clinic) {
    throw new Error("العيادة غير موجودة");
  }

  const normalizedPhone = params.patientPhone.replace(/\s+/g, "").trim();

  const patient = await prisma.patient.upsert({
    where: {
      clinicId_phone: { clinicId: clinic.id, phone: normalizedPhone },
    },
    update: {
      name:
        params.patientName && params.patientName !== normalizedPhone
          ? params.patientName
          : undefined,
    },
    create: {
      clinicId: clinic.id,
      name: params.patientName || normalizedPhone,
      phone: normalizedPhone,
    },
  });

  const conversation = await prisma.conversation.upsert({
    where: {
      clinicId_patientId: { clinicId: clinic.id, patientId: patient.id },
    },
    update: {
      channel: params.channel,
      lastMessageAt: new Date(),
      unreadCount: { increment: 1 },
    },
    create: {
      clinicId: clinic.id,
      patientId: patient.id,
      channel: params.channel,
      status: "bot_active",
      unreadCount: 1,
      lastMessageAt: new Date(),
    },
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      sender: "patient",
      content: params.messageText,
    },
  });

  if (!clinic.aiEnabled || conversation.status === "human_takeover") {
    return {
      conversationId: conversation.id,
      reply: "",
      action: { type: "none" },
      engine: "builtin",
      botSkipped: true,
    };
  }

  const history = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
    take: 20,
    select: { sender: true, content: true },
  });

  const source = params.channel === "whatsapp" ? "whatsapp_ai" : "simulator";

  let replyResult: { reply: string; action: AgentActionSummary } | null = null;
  let usedEngine: "gemini" | "openai" | "builtin" = "builtin";

  if (process.env.GEMINI_API_KEY) {
    try {
      replyResult = await runGeminiAgent({
        clinic,
        history,
        patientName: patient.name,
        patientPhone: patient.phone,
        source,
      });
      if (replyResult) usedEngine = "gemini";
    } catch (err) {
      console.warn("Gemini fallback triggered:", err);
    }
  }

  if (!replyResult) {
    replyResult = await runBuiltinArabicAgent({
      clinic,
      history,
      latestText: params.messageText,
      patientName: patient.name,
      patientPhone: patient.phone,
      source,
    });
    usedEngine = "builtin";
  }

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      sender: "ai",
      content: replyResult.reply,
      metadataJson: JSON.stringify({
        engine: usedEngine,
        action: replyResult.action,
      }),
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { lastMessageAt: new Date() },
  });

  return {
    conversationId: conversation.id,
    reply: replyResult.reply,
    action: replyResult.action,
    engine: usedEngine,
  };
}
