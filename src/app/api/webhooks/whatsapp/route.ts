import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  extractWhatsAppMessages,
  sendWhatsAppCloudMessage,
  verifyMetaWebhookSignature,
} from "@/lib/whatsapp";
import { processIncomingPatientMessage } from "@/lib/ai-agent";

/**
 * Meta WhatsApp Cloud API webhook verification handshake.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode !== "subscribe" || !token || !challenge) {
    return NextResponse.json({ error: "Invalid verification request" }, { status: 400 });
  }

  const clinic = await prisma.clinic.findFirst({
    where: { whatsappVerifyToken: token },
    select: { id: true },
  });

  if (!clinic) {
    return NextResponse.json({ error: "Verify token mismatch" }, { status: 403 });
  }

  return new NextResponse(challenge, {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

/**
 * Receive incoming WhatsApp messages and respond via the AI booking engine.
 */
export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-hub-signature-256");

    if (
      !verifyMetaWebhookSignature(
        rawBody,
        signature,
        process.env.WHATSAPP_APP_SECRET
      )
    ) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }

    const payload = JSON.parse(rawBody) as unknown;
    const incomingMessages = extractWhatsAppMessages(payload);

    for (const msg of incomingMessages) {
      const clinic = await prisma.clinic.findFirst({
        where: { whatsappPhoneNumberId: msg.phoneNumberId },
      });
      if (!clinic) continue;

      const aiResult = await processIncomingPatientMessage({
        clinicId: clinic.id,
        patientName: msg.contactName,
        patientPhone: msg.fromPhone,
        messageText: msg.text,
        channel: "whatsapp",
      });

      if (!aiResult.botSkipped && aiResult.reply && clinic.whatsappAccessToken) {
        await sendWhatsAppCloudMessage({
          phoneNumberId: msg.phoneNumberId,
          accessToken: clinic.whatsappAccessToken,
          toPhone: msg.fromPhone,
          text: aiResult.reply,
        });
      }
    }

    return NextResponse.json({ status: "ok", processed: incomingMessages.length });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
