"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  CalendarCheck,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";

interface SimMessage {
  id: string;
  sender: "patient" | "ai" | "staff";
  content: string;
  createdAt: string;
}

const QUICK_PROMPTS = [
  "مساء الخير، بكام سعر الكشف؟",
  "إيه المواعيد المتاحة بكرة؟",
  "احجزلي بكرة الساعة 3 العصر اسمي كريم نبيل",
  "فين عنوان العيادة ومواعيد العمل؟",
  "عاوز ألغي موعدي",
];

export default function SimulatorPage() {
  const [patientName, setPatientName] = useState("سلمى حسام");
  const [patientPhone, setPatientPhone] = useState("201099887766");
  const [messages, setMessages] = useState<SimMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [lastActionBanner, setLastActionBanner] = useState("");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/simulator?phone=${encodeURIComponent(patientPhone)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as { messages?: SimMessage[] };
      setMessages(data.messages ?? []);
    } catch {
      // Ignore history load failures; user can still send messages
    }
  }, [patientPhone]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(text: string) {
    if (!text.trim()) return;
    setSending(true);
    setLastActionBanner("");
    setError("");
    try {
      const res = await fetch("/api/simulator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          patientPhone,
          message: text.trim(),
        }),
      });
      const data = (await res.json()) as {
        messages?: SimMessage[];
        action?: { type: string; details?: string };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "تعذر إرسال الرسالة");
        return;
      }
      if (data.messages) setMessages(data.messages);
      if (data.action?.type === "booked") {
        setLastActionBanner(
          `تم تسجيل موعد فعلي في جدول العيادة (${data.action.details ?? ""})`
        );
      } else if (data.action?.type === "cancelled") {
        setLastActionBanner("تم إلغاء الموعد في الجدول.");
      }
      setInput("");
    } catch {
      setError("حدث خطأ في الاتصال، حاول مرة أخرى");
    } finally {
      setSending(false);
    }
  }

  async function resetChat() {
    setError("");
    try {
      await fetch(`/api/simulator?phone=${encodeURIComponent(patientPhone)}`, {
        method: "DELETE",
      });
      setMessages([]);
      setLastActionBanner("");
    } catch {
      setError("تعذر بدء محادثة جديدة، حاول مرة أخرى");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="section-label">مساحة العمل</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-ink sm:text-3xl">
            تجربة الرد الآلي
            <span className="badge-gold">محاكي واتساب</span>
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            اختبر استقبال الرسائل والحجز التلقائي كأنك مريض قبل ربط رقم العيادة
          </p>
        </div>

        <button type="button" onClick={() => void resetChat()} className="btn-secondary">
          <RotateCcw className="h-4 w-4" />
          بدء محادثة جديدة
        </button>
      </div>

      {lastActionBanner && (
        <div className="animate-fade-up flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-green/25 bg-brand-green/10 px-4 py-3 text-sm font-bold text-brand-green">
          <span className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 shrink-0" />
            {lastActionBanner}
          </span>
          <Link
            href="/dashboard/appointments"
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-green px-3 py-1.5 text-xs text-white transition hover:bg-brand-green/90"
          >
            <CalendarCheck className="h-3.5 w-3.5" />
            مشاهدة في جدول المواعيد
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-brand-coffee/25 bg-sand px-4 py-3 text-sm font-semibold text-brand-chocolate"
        >
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Controls & Quick Prompts */}
        <div className="card h-fit space-y-4 p-5">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-ink">
            <MessageCircle className="h-4 w-4 text-brand" />
            بيانات المريض التجريبي
          </h2>

          <div className="space-y-3">
            <div>
              <label className="label" htmlFor="sim-name">
                اسم المريض
              </label>
              <input
                id="sim-name"
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="input"
              />
            </div>

            <div>
              <label className="label" htmlFor="sim-phone">
                رقم الهاتف التجريبي
              </label>
              <input
                id="sim-phone"
                type="text"
                dir="ltr"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                className="input text-right"
              />
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-muted">
              <Sparkles className="h-3.5 w-3.5 text-brand-gold" />
              رسائل سريعة للتجربة (اضغط للإرسال):
            </p>
            <div className="flex flex-col gap-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendMessage(q)}
                  className="rounded-xl border border-line bg-cream px-3 py-2 text-right text-xs font-semibold text-ink transition hover:border-brand/40 hover:bg-sand disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Window */}
        <div className="flex h-[600px] flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between bg-brand-chocolate px-5 py-3.5 text-ondark">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-cream">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold">استقبال العيادة — واتساب</p>
                <p className="text-[11px] text-ondark/70">
                  متصل بجدول المواعيد الفعلي للعيادة
                </p>
              </div>
            </div>
            <span className="badge-gold">معاينة حية</span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-cream p-4 scrollbar-thin">
            {messages.length === 0 ? (
              <div className="mx-auto mt-16 max-w-sm rounded-2xl border border-line bg-card p-4 text-center text-xs leading-relaxed text-muted shadow-soft">
                ابدأ بكتابة رسالة من الأسفل أو اختر أحد الأسئلة السريعة لتجربة
                الحجز التلقائي.
              </div>
            ) : (
              messages.map((m) => {
                const isPatient = m.sender === "patient";
                return (
                  <div
                    key={m.id}
                    className={`animate-fade-up max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm shadow-soft sm:max-w-[78%] ${
                      isPatient
                        ? "mr-auto rounded-tl-none border border-line bg-white text-ink"
                        : "ml-auto rounded-tr-none bg-brand text-cream"
                    }`}
                  >
                    {m.content}
                    <span
                      className={`mt-1 block text-left text-[10px] ${
                        isPatient ? "text-muted/80" : "text-cream/70"
                      }`}
                    >
                      {new Date(m.createdAt).toLocaleTimeString("ar-EG", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-line bg-card p-3"
          >
            <label htmlFor="sim-input" className="sr-only">
              اكتب رسالة المريض هنا
            </label>
            <input
              id="sim-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب رسالة المريض هنا..."
              className="input flex-1 !rounded-full !bg-cream"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-cream transition hover:bg-brand-coffee disabled:opacity-60"
              aria-label="إرسال"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
