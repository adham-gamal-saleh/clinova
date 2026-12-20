import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  extractDateFromText,
  extractTime24FromText,
} from "@/lib/ai-agent";
import {
  extractWhatsAppMessages,
  verifyMetaWebhookSignature,
} from "@/lib/whatsapp";

describe("Arabic time and date extraction", () => {
  it("parses spoken Arabic afternoon and half-hour times", () => {
    expect(extractTime24FromText("عاوز أحجز الساعة 3 العصر")).toBe("15:00");
    expect(extractTime24FromText("مناسب ليا الساعه 5 ونص")).toBe("17:30");
    expect(extractTime24FromText("الساعة 10:30 صباحا")).toBe("10:30");
    expect(extractTime24FromText("14:00")).toBe("14:00");
  });

  it("parses relative Arabic dates and ISO dates", () => {
    const fixedNow = new Date(2026, 10, 29, 10, 0, 0); // 2026-11-29
    expect(extractDateFromText("عاوز موعد بكرة", fixedNow)).toBe("2026-11-30");
    expect(extractDateFromText("النهاردة متاح؟", fixedNow)).toBe("2026-11-29");
    expect(extractDateFromText("يوم 2026-12-10", fixedNow)).toBe("2026-12-10");
  });
});

describe("WhatsApp webhook helpers", () => {
  it("verifies valid X-Hub-Signature-256 and rejects tampered payloads", () => {
    const body = JSON.stringify({ hello: "world" });
    const secret = "test-app-secret";
    const validSig =
      "sha256=" +
      crypto.createHmac("sha256", secret).update(body).digest("hex");

    expect(verifyMetaWebhookSignature(body, validSig, secret)).toBe(true);
    expect(
      verifyMetaWebhookSignature(body, "sha256=0000000000", secret)
    ).toBe(false);
  });

  it("extracts text messages from Meta webhook structure", () => {
    const payload = {
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "998877" },
                contacts: [
                  { wa_id: "201012345678", profile: { name: "أحمد علي" } },
                ],
                messages: [
                  {
                    id: "wamid.123",
                    from: "201012345678",
                    type: "text",
                    text: { body: "بكام الكشف؟" },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const msgs = extractWhatsAppMessages(payload);
    expect(msgs).toHaveLength(1);
    expect(msgs[0]).toEqual({
      phoneNumberId: "998877",
      fromPhone: "201012345678",
      contactName: "أحمد علي",
      messageId: "wamid.123",
      text: "بكام الكشف؟",
    });
  });
});
