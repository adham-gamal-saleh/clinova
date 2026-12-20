"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";

const SPECIALTY_OPTIONS = [
  "الجلدية والتجميل",
  "طب الأسنان",
  "طب الأطفال",
  "النساء والتوليد",
  "العظام",
  "الباطنة",
  "العيون",
  "الأنف والأذن",
  "المخ والأعصاب",
  "القلب",
  "المسالك",
  "تخصص آخر",
];

export default function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          specialty: specialty || null,
          message: message.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "تعذر إرسال الرسالة، حاول مرة أخرى");
        return;
      }
      setSent(true);
      setName("");
      setPhone("");
      setSpecialty("");
      setMessage("");
    } catch {
      setError("تعذر الاتصال بالخادم، حاول مرة أخرى");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-line bg-white p-8 text-center shadow-soft">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-green/10 text-brand-green">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h3 className="mt-5 text-xl font-black text-ink">
          وصلتنا رسالتك بنجاح
        </h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          شكراً لاهتمامك بـ CLINOVA. فريقنا هيتواصل معك في أقرب وقت لتجهيز
          عيادتك على النظام.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="btn-secondary mt-6"
        >
          إرسال رسالة أخرى
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-line bg-white p-6 shadow-soft sm:p-8"
    >
      <h3 className="text-lg font-black text-ink">اطلب عرضاً أو استشارة</h3>
      <p className="mt-1 text-sm text-muted">
        املأ البيانات وهنرجعلك بكل التفاصيل.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-brand-coffee/25 bg-sand px-3.5 py-2.5 text-sm font-semibold text-brand-chocolate"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="label">
            الاسم بالكامل
          </label>
          <input
            id="contact-name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="د. محمد علي"
            className="input"
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className="label">
            رقم الهاتف / واتساب
          </label>
          <input
            id="contact-phone"
            type="tel"
            required
            minLength={8}
            maxLength={25}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01xxxxxxxxx"
            dir="ltr"
            className="input text-right"
          />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="contact-specialty" className="label">
          تخصص العيادة
        </label>
        <select
          id="contact-specialty"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          className="input"
        >
          <option value="">اختر التخصص (اختياري)</option>
          {SPECIALTY_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        <label htmlFor="contact-message" className="label">
          رسالتك
        </label>
        <textarea
          id="contact-message"
          required
          minLength={5}
          maxLength={1000}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="احكيلنا عن عيادتك وعايز تبدأ إزاي..."
          className="input resize-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary mt-5 w-full py-3"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        إرسال الرسالة
      </button>
    </form>
  );
}
