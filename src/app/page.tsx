import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  BellRing,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Globe,
  Inbox,
  MapPin,
  MessageSquareText,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import BrandLogo from "@/components/BrandLogo";
import SiteHeader from "@/components/site/SiteHeader";
import ClinicExplorer from "@/components/site/ClinicExplorer";
import ContactForm from "@/components/site/ContactForm";
import {
  HeroChatShowcase,
  InteractivePricing,
  ScrollReveal,
} from "@/components/MotionPrimitives";

export const dynamic = "force-dynamic";

const METRICS = [
  { value: "أقل من 5 ثوانٍ", label: "متوسط سرعة الرد على رسائل المرضى" },
  { value: "24 / 7", label: "استقبال الحجوزات حتى بعد مواعيد العمل" },
  { value: "حتى 38%", label: "تراجع في نسبة غياب المرضى بالتذكيرات" },
];

const WHY_FEATURES = [
  {
    icon: Bot,
    title: "استقبال آلي عبر واتساب",
    desc: "يرد على استفسارات المرضى فوراً بالعربية ويحوّل المحادثة إلى موعد مؤكد دون تدخل منك.",
  },
  {
    icon: CalendarCheck,
    title: "جدول مواعيد ذكي",
    desc: "فحص حقيقي للتعارض قبل كل حجز، فلا تتكرر المواعيد ولا تُحجز نفس الساعة مرتين.",
  },
  {
    icon: BellRing,
    title: "تذكيرات تلقائية",
    desc: "رسائل تذكير قبل الموعد بـ 24 ساعة و3 ساعات لتقليل الغياب والحفاظ على جدول يومك.",
  },
  {
    icon: Inbox,
    title: "صندوق رسائل موحد",
    desc: "كل محادثات المرضى في شاشة واحدة، مع إمكانية استلام المحادثة يدوياً بضغطة زر.",
  },
  {
    icon: Globe,
    title: "صفحة حجز خاصة بعيادتك",
    desc: "رابط حجز إلكتروني أنيق لمرضاك يعمل بدون تطبيق وبدون إنشاء حساب.",
  },
  {
    icon: BarChart3,
    title: "تقارير وتحليلات",
    desc: "اعرف إيراداتك، نسبة الحضور، وأداء الأطباء والخدمات من لوحة تحكم واحدة.",
  },
];

const BOOKING_STEPS = [
  {
    number: "01",
    title: "اختر عيادتك والطبيب",
    desc: "تصفح العيادات المتاحة، اختر التخصص والطبيب المناسب لحالتك.",
  },
  {
    number: "02",
    title: "حدد الخدمة والوقت",
    desc: "شاهد الأسعار والمواعيد المتاحة فعلياً واختر اليوم والساعة اللي تناسبك.",
  },
  {
    number: "03",
    title: "أكد واحصل على التذكير",
    desc: "استلم تأكيد الحجز فوراً، وهيوصلك تذكير قبل الموعد بوقت كافٍ.",
  },
];

function doctorInitials(name: string): string {
  const cleaned = name.replace(/^(د\.?|dr\.?)\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ط";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export default async function LandingPage() {
  const featuredDoctors = await prisma.doctor.findMany({
    where: { active: true },
    include: {
      clinic: { select: { name: true, slug: true, city: true } },
    },
    orderBy: { appointments: { _count: "desc" } },
    take: 6,
  });

  return (
    <div className="min-h-screen bg-cream text-ink">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 -top-28 h-[420px] w-[420px] rounded-full bg-sand"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 right-[-120px] h-[360px] w-[360px] rounded-full bg-brand-gold/10"
        />

        <div className="container-page relative pb-16 pt-12 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="animate-fade-up lg:col-span-6">
              <div className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-bold text-brand shadow-sm">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-brand-green" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-green" />
                </span>
                منصة إدارة العيادات الذكية
              </div>

              <h1 className="text-3xl font-black leading-[1.35] text-ink sm:text-5xl sm:leading-[1.25]">
                عيادتك تستحق نظاماً{" "}
                <span className="relative inline-block text-brand">
                  أذكى وأرقى
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 right-0 h-1.5 w-full rounded-full bg-brand-gold/50"
                  />
                </span>{" "}
                لإدارة كل شيء
              </h1>

              <p className="mt-6 text-base leading-relaxed text-muted sm:text-lg">
                <strong className="font-extrabold text-ink">CLINOVA</strong>{" "}
                يجمع الحجوزات، المرضى، الأطباء، الاستقبال الآلي عبر واتساب،
                والتقارير الذكية في منصة واحدة أنيقة — عشان تدير عيادتك بثقة
                وهدوء.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link href="/register" className="btn-primary px-6 py-3.5 text-base">
                  ابدأ الآن مجاناً
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <a href="#clinics" className="btn-secondary px-6 py-3.5 text-base">
                  ابحث عن عيادة واحجز
                </a>
                <Link
                  href="/login"
                  className="px-2 py-2 text-sm font-bold text-brand hover:underline"
                >
                  معاينة النظام (Demo)
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-semibold text-muted sm:text-sm">
                <span className="flex items-center gap-1.5">
                  <PhoneCall className="h-4 w-4 text-brand-green" />
                  يعمل مع واتساب الرسمي للعيادة
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-brand-green" />
                  مناسب للعيادات والمراكز الطبية
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-brand-green" />
                  بيانات معزولة لكل عيادة
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroChatShowcase />
            </div>
          </div>
        </div>
      </section>

      {/* Metrics strip */}
      <section className="bg-sand">
        <div className="container-page grid divide-y divide-line py-4 md:grid-cols-3 md:divide-x md:divide-x-reverse md:divide-y-0">
          {METRICS.map((m, i) => (
            <ScrollReveal key={m.label} delayMs={i * 80} className="py-6 md:px-8">
              <p className="text-2xl font-black text-brand sm:text-3xl">
                {m.value}
              </p>
              <p className="mt-1.5 text-sm text-muted">{m.label}</p>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Specialties + clinic search */}
      <section className="py-20">
        <div className="container-page">
          <ClinicExplorer />
        </div>
      </section>

      {/* Featured doctors */}
      <section id="doctors" className="scroll-mt-24 bg-sand py-20">
        <div className="container-page">
          <ScrollReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <span className="section-label">أطباء مميزون</span>
                <h2 className="mt-2 text-2xl font-black text-ink sm:text-3xl">
                  نخبة من الأطباء على منصة CLINOVA
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                  تعرف على أطباء العيادات المسجلة واحجز مع الطبيب المناسب لك
                  مباشرة.
                </p>
              </div>
              <a href="#clinics" className="btn-secondary">
                عرض كل العيادات
              </a>
            </div>
          </ScrollReveal>

          {featuredDoctors.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-inputline bg-white p-10 text-center">
              <Stethoscope className="mx-auto h-8 w-8 text-brand" />
              <h3 className="mt-3 text-base font-extrabold text-ink">
                لا يوجد أطباء مضافون بعد
              </h3>
              <p className="mt-1.5 text-sm text-muted">
                سجّل عيادتك وأضف أطباءك وخدماتك لظهورهم هنا.
              </p>
              <Link href="/register" className="btn-primary mt-5">
                سجّل عيادتك
              </Link>
            </div>
          ) : (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredDoctors.map((doctor, idx) => (
                <ScrollReveal key={doctor.id} delayMs={idx * 60}>
                  <article className="card card-hover flex h-full flex-col p-6">
                    <div className="flex items-center gap-4">
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-base font-black text-cream">
                        {doctorInitials(doctor.name)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-extrabold text-ink">
                          {doctor.name}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-xs font-bold text-brand-green">
                          {doctor.specialty}
                        </p>
                      </div>
                    </div>

                    {doctor.bio && (
                      <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-muted">
                        {doctor.bio}
                      </p>
                    )}

                    <div className="mt-auto pt-5">
                      <div className="flex items-center gap-1.5 border-t border-line pt-4 text-xs font-semibold text-muted">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                        <span className="truncate">
                          {doctor.clinic.name} • {doctor.clinic.city}
                        </span>
                      </div>
                      <Link
                        href={`/book/${doctor.clinic.slug}`}
                        className="mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-brand transition hover:gap-2.5"
                      >
                        احجز مع الطبيب
                        <ArrowLeft className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Booking steps */}
      <section id="booking" className="scroll-mt-24 py-20">
        <div className="container-page">
          <ScrollReveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="section-label">الحجز الإلكتروني</span>
              <h2 className="mt-2 text-2xl font-black text-ink sm:text-3xl">
                احجز موعدك في 3 خطوات بسيطة
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                مرضاك يحجزون في أي وقت من أي مكان — بدون تطبيق وبدون إنشاء
                حساب.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {BOOKING_STEPS.map((step, idx) => (
              <ScrollReveal key={step.number} delayMs={idx * 80}>
                <div className="card card-hover relative h-full p-6">
                  <span className="text-3xl font-black text-brand-gold">
                    {step.number}
                  </span>
                  <h3 className="mt-3 text-lg font-extrabold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {step.desc}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <a href="#clinics" className="btn-primary px-7 py-3.5 text-base">
              ابحث عن عيادة وابدأ الحجز
              <ArrowLeft className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Why CLINOVA */}
      <section id="why" className="scroll-mt-24 pb-20">
        <div className="container-page">
          <ScrollReveal>
            <div className="relative overflow-hidden rounded-3xl bg-brand-chocolate px-6 py-12 text-ondark shadow-lift sm:px-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand/40 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 -right-20 h-72 w-72 rounded-full bg-brand-green/25 blur-3xl"
              />

              <div className="relative max-w-2xl">
                <span className="text-xs font-extrabold tracking-wide text-brand-gold">
                  لماذا CLINOVA؟
                </span>
                <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                  كل ما تحتاجه عيادتك في منصة واحدة متكاملة
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ondark/70 sm:text-base">
                  من أول رسالة للمريض لحد آخر تقرير شهري — نظام مبني خصيصاً
                  للعيادات الطبية ومراكز التجميل.
                </p>
              </div>

              <div className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {WHY_FEATURES.map((feature, idx) => {
                  const Icon = feature.icon;
                  return (
                    <ScrollReveal key={feature.title} delayMs={idx * 60}>
                      <div className="h-full rounded-2xl border border-white/10 bg-white/[0.05] p-6 transition-colors hover:bg-white/[0.09]">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
                          <Icon className="h-5 w-5" />
                        </span>
                        <h3 className="mt-4 text-base font-extrabold text-ondark">
                          {feature.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-ondark/65">
                          {feature.desc}
                        </p>
                      </div>
                    </ScrollReveal>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-24 border-y border-line bg-white py-20">
        <div className="container-page">
          <ScrollReveal>
            <div className="text-center">
              <span className="section-label">خطط الاشتراك</span>
              <h2 className="mt-2 text-2xl font-black text-ink sm:text-3xl">
                أسعار واضحة تناسب حجم عيادتك
              </h2>
              <p className="mt-2 text-sm text-muted">
                تغطي تكلفة الاشتراك نفسها من أول بضعة حجوزات إضافية كل شهر.
              </p>
            </div>
          </ScrollReveal>

          <InteractivePricing />
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="scroll-mt-24 bg-sand py-20">
        <div className="container-page grid gap-8 lg:grid-cols-2 lg:items-stretch">
          <ScrollReveal>
            <div className="flex h-full flex-col justify-between rounded-3xl bg-brand-chocolate p-8 text-ondark sm:p-10">
              <div>
                <BrandLogo tone="light" />
                <h2 className="mt-8 text-2xl font-black leading-snug sm:text-3xl">
                  جاهز تنقل عيادتك لمستوى تاني؟
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-ondark/70 sm:text-base">
                  احكيلنا عن عيادتك وهنساعدك تجهز النظام بالكامل — من إضافة
                  الأطباء والخدمات لحد ربط واتساب الرسمي.
                </p>
              </div>

              <ul className="mt-10 space-y-4">
                {[
                  "استشارة مجانية لتجهيز نظام عيادتك",
                  "جولة تعريفية كاملة على لوحة التحكم",
                  "دعم فني بالعربية ومتابعة مستمرة",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm font-semibold">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-green/25 text-ondark">
                      <CheckCircle2 className="h-4 w-4 text-brand-gold" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-10 flex items-center gap-2 text-xs text-ondark/50">
                <Clock className="h-3.5 w-3.5" />
                نرد على طلباتكم خلال 24 ساعة عمل
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={100}>
            <ContactForm />
          </ScrollReveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-brand-chocolate pt-14 text-ondark">
        <div className="container-page grid gap-10 pb-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo tone="light" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ondark/60">
              CLINOVA منصة متكاملة لإدارة العيادات الطبية ومراكز التجميل:
              حجوزات ذكية، استقبال آلي عبر واتساب، تقارير دقيقة، وتجربة راقية
              للمرضى.
            </p>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-sm font-extrabold text-ondark">المنصة</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-ondark/60">
              <li>
                <a href="#specialties" className="transition hover:text-ondark">
                  التخصصات
                </a>
              </li>
              <li>
                <a href="#doctors" className="transition hover:text-ondark">
                  الأطباء
                </a>
              </li>
              <li>
                <a href="#why" className="transition hover:text-ondark">
                  المميزات
                </a>
              </li>
              <li>
                <a href="#pricing" className="transition hover:text-ondark">
                  الباقات
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-sm font-extrabold text-ondark">للعيادات</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-ondark/60">
              <li>
                <Link href="/register" className="transition hover:text-ondark">
                  تسجيل عيادة جديدة
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition hover:text-ondark">
                  دخول لوحة التحكم
                </Link>
              </li>
              <li>
                <a href="#clinics" className="transition hover:text-ondark">
                  حجز موعد إلكتروني
                </a>
              </li>
              <li>
                <a href="#contact" className="transition hover:text-ondark">
                  تواصل مع المبيعات
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-sm font-extrabold text-ondark">تواصل معنا</h4>
            <p className="mt-4 text-sm leading-relaxed text-ondark/60">
              عندك سؤال عن النظام أو محتاج مساعدة في الإعداد؟ ابعتلنا من نموذج
              التواصل وفريقنا هيرد عليك.
            </p>
            <a href="#contact" className="btn-green mt-4">
              <MessageSquareText className="h-4 w-4" />
              راسلنا الآن
            </a>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="container-page flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-ondark/50">
            <p>
              © {new Date().getFullYear()} CLINOVA. جميع الحقوق محفوظة.
            </p>
            <p dir="ltr">Smart Clinic Management System</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
