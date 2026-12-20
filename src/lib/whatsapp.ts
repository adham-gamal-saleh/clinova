import crypto from "crypto";

export interface IncomingWhatsAppMessage {
  phoneNumberId: string;
  fromPhone: string;
  contactName: string;
  messageId: string;
  text: string;
}

/**
 * Verify X-Hub-Signature-256 header sent by Meta WhatsApp Cloud API.
 */
export function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string | undefined
): boolean {
  if (!appSecret) return true; // Skip signature verification if app secret is not configured
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }
  const receivedHex = signatureHeader.slice("sha256=".length);
  const expectedHex = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(receivedHex, "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Extract incoming text messages from Meta WhatsApp Cloud API webhook payload.
 */
export function extractWhatsAppMessages(
  payload: unknown
): IncomingWhatsAppMessage[] {
  const messages: IncomingWhatsAppMessage[] = [];
  if (!payload || typeof payload !== "object") return messages;

  const entries = (payload as { entry?: unknown[] }).entry;
  if (!Array.isArray(entries)) return messages;

  for (const entry of entries) {
    const changes = (entry as { changes?: unknown[] }).changes;
    if (!Array.isArray(changes)) continue;

    for (const change of changes) {
      const value = (change as { value?: Record<string, unknown> }).value;
      if (!value) continue;

      const metadata = value.metadata as
        | { phone_number_id?: string }
        | undefined;
      const phoneNumberId = metadata?.phone_number_id;
      if (!phoneNumberId) continue;

      const contacts = Array.isArray(value.contacts)
        ? (value.contacts as Array<{
            wa_id?: string;
            profile?: { name?: string };
          }>)
        : [];
      const incoming = Array.isArray(value.messages)
        ? (value.messages as Array<{
            id?: string;
            from?: string;
            type?: string;
            text?: { body?: string };
          }>)
        : [];

      for (const msg of incoming) {
        if (msg.type !== "text" || !msg.from || !msg.text?.body) continue;
        const contact = contacts.find((c) => c.wa_id === msg.from);
        messages.push({
          phoneNumberId,
          fromPhone: msg.from,
          contactName: contact?.profile?.name || msg.from,
          messageId: msg.id || `wa-${Date.now()}`,
          text: msg.text.body.trim(),
        });
      }
    }
  }

  return messages;
}

/**
 * Send a text message using Meta WhatsApp Cloud API v21.0.
 */
export async function sendWhatsAppCloudMessage(params: {
  phoneNumberId: string;
  accessToken: string;
  toPhone: string;
  text: string;
}): Promise<{ ok: boolean; externalId?: string; error?: string }> {
  try {
    const url = `https://graph.facebook.com/v21.0/${params.phoneNumberId}/messages`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: params.toPhone,
        type: "text",
        text: { body: params.text },
      }),
    });

    const data = (await res.json()) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        ok: false,
        error: data.error?.message || `HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      externalId: data.messages?.[0]?.id,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}
