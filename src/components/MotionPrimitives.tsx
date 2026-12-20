"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, RotateCcw } from "lucide-react";

interface ScrollRevealProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}

/**
 * Reveals content smoothly on scroll using IntersectionObserver.
 */
export function ScrollReveal({
  children,
  delayMs = 0,
  className = "",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface ChatStep {
  id: number;
  sender: "patient" | "clinic";
  text: string;
  time: string;
}

const DEMO_SCRIPT: ChatStep[] = [
  {
    id: 1,
    sender: "patient",
    text: "مساء الخير، كنت عاوزة أعرف سعر كشف الجلدية مع د. سارة، وهل في مواعيد بكرة؟",
    time: "10:41 م",
  },
  {
    id: 2,
    sender: "clinic",
    text: "مساء النور يا فندم، أهلاً بك في عيادة النور. كشف الجلدية والتجميل 450 ج.م. متاح غداً مواعيد الساعة 2:00 م، 2:30 م، و4:00 م.",
    time: "10:41 م",
  },
  {
    id: 3,
    sender: "patient",
    text: "الساعة 2:00 الظهر مناسبة جداً، اسمي منى عادل.",
    time: "10:42 م",
  },
  {
    id: 4,
    sender: "clinic",
    text: "تم تأكيد حجزك يا أستاذة منى غداً الساعة 2:00 م مع د. سارة العشري. هنبعت لحضرتك تذكير قبل الموعد بـ 24 ساعة.",
    time: "10:42 م",
  },
];

/**
 * Animated WhatsApp conversation showcase with typing indicator and live booking confirmation pill.
 */
export function HeroChatShowcase() {
  const [visibleCount, setVisibleCount] = useState(1);
  const [typingFor, setTypingFor] = useState<"clinic" | "patient" | null>(
    "clinic"
  );
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    setVisibleCount(1);
    setTypingFor("clinic");

    const timers: ReturnType<typeof setTimeout>[] = [];

    timers.push(
      setTimeout(() => {
        setVisibleCount(2);
        setTypingFor("patient");
      }, 1150)
    );

    timers.push(
      setTimeout(() => {
        setVisibleCount(3);
        setTypingFor("clinic");
      }, 2400)
    );

    timers.push(
      setTimeout(() => {
        setVisibleCount(4);
        setTypingFor(null);
      }, 3700)
    );

    return () => timers.forEach(clearTimeout);
  }, [runId]);

  return (
    <div className="relative">
      {/* Subtle animated booking notification card */}
      <div
        className={`animate-float-slow relative z-10 -mb-4 mr-3 flex w-fit max-w-[92%] items-center justify-between gap-4 rounded-2xl border border-line bg-white/95 px-4 py-2.5 shadow-soft backdrop-blur transition-all duration-500 ${
          visibleCount >= 4
            ? "translate-y-0 opacity-100"
            : "translate-y-2 opacity-0"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-green/10 text-brand-green">
            <Check className="h-4 w-4" />
          </span>
          <div className="text-xs">
            <p className="font-bold text-ink">حجز جديد أضيف تلقائياً للجدول</p>
            <p className="text-muted">منى عادل • غداً 2:00 م — د. سارة</p>
          </div>
        </div>
        <span className="badge-green">مؤكد</span>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-line bg-white shadow-lift">
        {/* Top bar */}
        <div className="flex items-center justify-between bg-brand-chocolate px-5 py-4 text-ondark">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-black text-cream">
              ن
              <span className="absolute -bottom-0.5 -left-0.5 h-3 w-3 rounded-full border-2 border-brand-chocolate bg-brand-green" />
            </div>
            <div>
              <p className="text-sm font-bold text-ondark">عيادة النور التخصصية</p>
              <p className="text-[11px] text-ondark/60">
                الاستقبال الآلي • واتساب الرسمي
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRunId((r) => r + 1)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-ondark transition hover:bg-white/20"
            title="إعادة تشغيل المحادثة"
          >
            <RotateCcw className="h-3 w-3" />
            إعادة
          </button>
        </div>

        {/* Chat thread */}
        <div className="min-h-[310px] space-y-3 bg-cream p-4 text-sm">
          {DEMO_SCRIPT.slice(0, visibleCount).map((msg) => {
            const isPatient = msg.sender === "patient";
            return (
              <div
                key={msg.id}
                className={`animate-fade-up max-w-[85%] rounded-2xl px-4 py-2.5 leading-relaxed shadow-sm ${
                  isPatient
                    ? "mr-auto rounded-tl-sm border border-line bg-white text-ink"
                    : "ml-auto rounded-tr-sm bg-brand text-cream"
                }`}
              >
                <p>{msg.text}</p>
                <span
                  className={`mt-1 block text-left text-[10px] ${
                    isPatient ? "text-muted" : "text-ondark/70"
                  }`}
                >
                  {msg.time} {!isPatient && "✓✓"}
                </span>
              </div>
            );
          })}

          {typingFor && (
            <div
              className={`flex w-fit items-center gap-1 rounded-2xl px-4 py-3 shadow-sm ${
                typingFor === "patient"
                  ? "mr-auto border border-line bg-white"
                  : "ml-auto bg-brand"
              }`}
            >
              <span
                className={`typing-dot h-1.5 w-1.5 rounded-full ${
                  typingFor === "patient" ? "bg-muted" : "bg-cream"
                }`}
              />
              <span
                className={`typing-dot h-1.5 w-1.5 rounded-full ${
                  typingFor === "patient" ? "bg-muted" : "bg-cream"
                }`}
              />
              <span
                className={`typing-dot h-1.5 w-1.5 rounded-full ${
                  typingFor === "patient" ? "bg-muted" : "bg-cream"
                }`}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const PLANS = [
  {
    name: "عيادة طبيب واحد",
    monthly: 1200,
    annual: 950,
    desc: "مناسبة للعيادات الفردية وبداية الأتمتة",
    features: [
      "حتى 500 محادثة شهرياً",
      "ربط رقم واتساب واحد للعيادة",
      "جدول مواعيد وإدارة الخدمات",
      "تذكيرات تلقائية قبل الموعد",
    ],
    featured: false,
  },
  {
    name: "الباقة الاحترافية",
    monthly: 1950,
    annual: 1550,
    desc: "الخيار المفضل للعيادات متعددة التخصصات",
    features: [
      "حتى 2,500 محادثة شهرياً",
      "تعدد الأطباء والتخصصات",
      "صندوق رسائل موحد + تدخل بشري",
      "تقارير الحجوزات وتقليل الغياب",
      "أولوية في الدعم والإعداد",
    ],
    featured: true,
  },
  {
    name: "المراكز الطبية",
    monthly: 3500,
    annual: 2800,
    desc: "للمجمعات الطبية ومراكز التجميل الكبرى",
    features: [
      "محادثات وأطباء غير محدودين",
      "إعداد مخصص لأسلوب الرد",
      "حسابات متعددة لموظفي الاستقبال",
      "متابعة مباشرة مع مدير حساب",
    ],
    featured: false,
  },
];

/**
 * Interactive pricing grid with smooth monthly/annual billing toggle.
 */
export function InteractivePricing() {
  const [annual, setAnnual] = useState(false);

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <span
          className={`text-sm font-semibold ${
            !annual ? "text-ink" : "text-muted"
          }`}
        >
          دفع شهري
        </span>
        <button
          type="button"
          onClick={() => setAnnual(!annual)}
          role="switch"
          aria-checked={annual}
          aria-label="تبديل الدفع السنوي"
          className={`relative h-7 w-14 rounded-full p-1 transition-colors ${
            annual ? "bg-brand-green" : "bg-brand"
          }`}
        >
          <span
            className={`block h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${
              annual ? "-translate-x-7" : "translate-x-0"
            }`}
          />
        </button>
        <span
          className={`text-sm font-semibold ${
            annual ? "text-ink" : "text-muted"
          }`}
        >
          دفع سنوي
        </span>
        <span className="badge-green">وفر 20%</span>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {PLANS.map((plan, idx) => {
          const price = annual ? plan.annual : plan.monthly;
          return (
            <ScrollReveal key={plan.name} delayMs={idx * 90}>
              <div
                className={`relative flex h-full flex-col justify-between rounded-2xl border p-7 transition-all duration-300 hover:-translate-y-1 ${
                  plan.featured
                    ? "border-brand-chocolate bg-brand-chocolate text-ondark shadow-lift"
                    : "border-line bg-white text-ink hover:shadow-lift"
                }`}
              >
                <div>
                  {plan.featured && (
                    <span className="mb-3 inline-block rounded-full bg-brand-gold/20 px-3 py-1 text-xs font-bold text-brand-gold">
                      الأكثر اختياراً
                    </span>
                  )}
                  <h3 className="text-xl font-extrabold">{plan.name}</h3>
                  <p
                    className={`mt-1.5 text-sm ${
                      plan.featured ? "text-ondark/70" : "text-muted"
                    }`}
                  >
                    {plan.desc}
                  </p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="text-4xl font-black tracking-tight">
                      {price.toLocaleString("ar-EG")}
                    </span>
                    <span
                      className={`text-sm ${
                        plan.featured ? "text-ondark/70" : "text-muted"
                      }`}
                    >
                      ج.م / شهر
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3 text-sm">
                    {plan.features.map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            plan.featured ? "text-brand-gold" : "text-brand-green"
                          }`}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/register"
                  className={`mt-8 block rounded-xl py-3 text-center text-sm font-bold transition ${
                    plan.featured
                      ? "bg-cream text-brand-chocolate hover:bg-white"
                      : "bg-sand text-ink hover:bg-brand hover:text-cream"
                  }`}
                >
                  ابدأ التجربة الآن
                </Link>
              </div>
            </ScrollReveal>
          );
        })}
      </div>
    </div>
  );
}
