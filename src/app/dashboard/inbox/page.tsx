"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Inbox,
  Loader2,
  Send,
  UserCheck,
} from "lucide-react";
import { formatArabicTime, formatShortDate } from "@/lib/format";

interface MessageItem {
  id: string;
  sender: "patient" | "ai" | "staff";
  content: string;
  createdAt: string;
}

interface ConversationSummary {
  id: string;
  channel: string;
  status: "bot_active" | "human_takeover" | "closed";
  unreadCount: number;
  lastMessageAt: string;
  patient: { id: string; name: string; phone: string };
  messages: MessageItem[];
}

interface ConversationDetail {
  id: string;
  channel: string;
  status: "bot_active" | "human_takeover" | "closed";
  patient: { id: string; name: string; phone: string };
  messages: MessageItem[];
}

const CONV_STATUS: Record<string, { label: string; badge: string }> = {
  human_takeover: { label: "موظف", badge: "badge-gold" },
  bot_active: { label: "آلي", badge: "badge-green" },
  closed: { label: "مغلق", badge: "badge-neutral" },
};

export default function InboxPage() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [replyText, setReplyText] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sending, setSending] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState("");
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);

  const loadList = useCallback(async () => {
    setLoadError("");
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as {
        conversations?: ConversationSummary[];
      };
      const list = data.conversations ?? [];
      setConversations(list);
      setSelectedId((prev) => prev ?? list[0]?.id ?? null);
    } catch {
      setLoadError("تعذر تحميل المحادثات. حاول مرة أخرى.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadDetail = useCallback(async (convId: string) => {
    try {
      const res = await fetch(`/api/conversations/${convId}/messages`);
      if (!res.ok) return;
      const data = (await res.json()) as { conversation?: ConversationDetail };
      if (data.conversation) {
        setDetail(data.conversation);
      }
    } catch {
      // Keep previous detail on transient errors
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) {
      void loadDetail(selectedId);
    }
  }, [selectedId, loadDetail]);

  async function toggleMode() {
    if (!detail) return;
    setToggling(true);
    setError("");
    const nextStatus =
      detail.status === "human_takeover" ? "bot_active" : "human_takeover";
    try {
      const res = await fetch(`/api/conversations/${detail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error || "تعذر تحديث حالة المحادثة");
        return;
      }
      await Promise.all([loadDetail(detail.id), loadList()]);
    } catch {
      setError("حدث خطأ في الاتصال، حاول مرة أخرى");
    } finally {
      setToggling(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || !replyText.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/conversations/${detail.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyText.trim(), takeover: true }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error || "تعذر إرسال الرد");
        return;
      }
      setReplyText("");
      await Promise.all([loadDetail(detail.id), loadList()]);
    } catch {
      setError("حدث خطأ في الاتصال، حاول مرة أخرى");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="section-label">مساحة العمل</p>
        <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">
          صندوق الرسائل الموحد
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          راقب محادثات الرد الآلي وتدخل يدوياً في أي لحظة
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-brand-coffee/25 bg-sand px-4 py-3 text-sm font-semibold text-brand-chocolate"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
        </div>
      )}

      <div className="card grid h-[660px] overflow-hidden lg:grid-cols-3">
        {/* Conversations List */}
        <div
          className={`min-h-0 flex-col overflow-y-auto border-line lg:flex lg:border-l ${
            mobileThreadOpen ? "hidden" : "flex"
          }`}
        >
          {loadingList ? (
            <div className="flex items-center justify-center py-12 text-muted">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
              <AlertCircle className="h-7 w-7 text-brand" />
              <p className="text-sm font-semibold text-muted">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadList()}
                className="btn-secondary text-xs"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <Inbox className="h-8 w-8 text-muted/60" />
              <p className="text-sm font-semibold text-muted">
                لا توجد محادثات بعد. جرّب إرسال رسالة من شاشة تجربة الرد الآلي.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line/70">
              {conversations.map((conv) => {
                const lastMsg = conv.messages[0]?.content ?? "";
                const active = conv.id === selectedId;
                const meta = CONV_STATUS[conv.status] ?? CONV_STATUS.bot_active;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(conv.id);
                      setMobileThreadOpen(true);
                      setError("");
                    }}
                    className={`w-full px-4 py-3.5 text-right transition ${
                      active
                        ? "bg-brand/10"
                        : "hover:bg-cream/80"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-ink">
                        {conv.patient.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {conv.unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-cream">
                            {conv.unreadCount}
                          </span>
                        )}
                        <span className={meta.badge}>{meta.label}</span>
                      </div>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {conv.patient.phone} • {formatShortDate(conv.lastMessageAt)}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted">
                      {lastMsg || "لا توجد رسائل"}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Conversation Thread */}
        <div
          className={`min-h-0 flex-col lg:col-span-2 lg:flex ${
            mobileThreadOpen ? "flex" : "hidden"
          }`}
        >
          {!detail ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-muted">
              <Inbox className="h-8 w-8 text-muted/50" />
              اختر محادثة لعرض الرسائل
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-card px-4 py-3.5 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="رجوع إلى قائمة المحادثات"
                    onClick={() => setMobileThreadOpen(false)}
                    className="icon-btn bg-sand text-ink hover:bg-line lg:hidden"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <div>
                    <p className="font-extrabold text-ink">
                      {detail.patient.name}
                    </p>
                    <p className="text-xs text-muted">
                      {detail.patient.phone} •{" "}
                      {detail.channel === "whatsapp" ? "واتساب" : "محاكي"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void toggleMode()}
                  disabled={toggling}
                  className={
                    detail.status === "human_takeover"
                      ? "btn-green !px-3.5 !py-2 text-xs"
                      : "btn-secondary !px-3.5 !py-2 text-xs"
                  }
                >
                  {toggling ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : detail.status === "human_takeover" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <UserCheck className="h-4 w-4" />
                  )}
                  {detail.status === "human_takeover"
                    ? "إعادة تفعيل الرد الآلي"
                    : "استلام المحادثة يدوياً"}
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-cream p-4 scrollbar-thin">
                {detail.messages.map((msg) => {
                  const isPatient = msg.sender === "patient";
                  return (
                    <div
                      key={msg.id}
                      className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm shadow-soft sm:max-w-[75%] ${
                        isPatient
                          ? "mr-auto rounded-tl-none border border-line bg-white text-ink"
                          : msg.sender === "staff"
                          ? "ml-auto rounded-tr-none bg-brand-green text-white"
                          : "ml-auto rounded-tr-none bg-brand text-cream"
                      }`}
                    >
                      <span
                        className={`mb-1 block text-[10px] font-bold ${
                          isPatient
                            ? "text-muted"
                            : msg.sender === "staff"
                            ? "text-white/80"
                            : "text-cream/80"
                        }`}
                      >
                        {isPatient
                          ? detail.patient.name
                          : msg.sender === "staff"
                          ? "موظف العيادة"
                          : "الرد الآلي للعيادة"}
                      </span>
                      {msg.content}
                      <span
                        className={`mt-1 block text-left text-[10px] ${
                          isPatient ? "text-muted/80" : "text-white/70"
                        }`}
                      >
                        {formatArabicTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSendReply}
                className="flex items-center gap-2 border-t border-line bg-card p-3"
              >
                <label htmlFor="inbox-reply" className="sr-only">
                  اكتب رداً يدوياً للمريض
                </label>
                <input
                  id="inbox-reply"
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="اكتب رداً يدوياً للمريض (سيتم تحويل المحادثة للاستلام البشري)..."
                  className="input flex-1 !rounded-full !bg-cream"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="btn-primary !rounded-full !px-4"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  إرسال
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
