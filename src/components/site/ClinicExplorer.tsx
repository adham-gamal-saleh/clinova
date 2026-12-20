"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Baby,
  Bone,
  Brain,
  Droplets,
  Ear,
  Eye,
  HeartPulse,
  Loader2,
  MapPin,
  Search,
  Smile,
  Sparkles,
  Stethoscope,
  Syringe,
  X,
} from "lucide-react";

interface ClinicSummary {
  id: string;
  name: string;
  slug: string;
  specialty: string;
  city: string;
  address: string | null;
  phone: string | null;
  doctorsCount: number;
  servicesCount: number;
  specialties: string[];
}

const SPECIALTIES: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string[];
}[] = [
  {
    label: "الجلدية والتجميل",
    icon: Sparkles,
    keywords: ["جلد", "تجميل", "ليزر", "بشرة"],
  },
  { label: "طب الأسنان", icon: Smile, keywords: ["أسنان", "اسنان", "تقويم"] },
  { label: "طب الأطفال", icon: Baby, keywords: ["أطفال", "اطفال", "حديثي"] },
  {
    label: "النساء والتوليد",
    icon: HeartPulse,
    keywords: ["نساء", "توليد", "خصوبة"],
  },
  { label: "العظام", icon: Bone, keywords: ["عظام", "مفاصل", "عمود"] },
  { label: "الباطنة", icon: Stethoscope, keywords: ["باطنة", "باطنيه", "سكر", "ضغط"] },
  { label: "العيون", icon: Eye, keywords: ["عيون", "عيون", "نظر", "رمد"] },
  {
    label: "الأنف والأذن",
    icon: Ear,
    keywords: ["أنف", "اذن", "أذن", "حنجرة", "سمع"],
  },
  { label: "المخ والأعصاب", icon: Brain, keywords: ["مخ", "أعصاب", "اعصاب"] },
  { label: "القلب", icon: Activity, keywords: ["قلب", "أوعية", "اوعية"] },
  { label: "المسالك", icon: Droplets, keywords: ["مسالك", "كلى", "بول"] },
  { label: "التغذية والسمنة", icon: Syringe, keywords: ["تغذية", "سمنة", "نحافة", "تخسيس"] },
];

export default function ClinicExplorer() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState<string | null>(
    null
  );
  const [clinics, setClinics] = useState<ClinicSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const loadClinics = useCallback(async (search: string, signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const url = search
        ? `/api/public/clinics?q=${encodeURIComponent(search)}`
        : "/api/public/clinics";
      const res = await fetch(url, { signal });
      const data = (await res.json()) as { clinics?: ClinicSummary[]; error?: string };
      if (!res.ok) throw new Error(data.error || "تعذر تحميل العيادات");
      setClinics(data.clinics ?? []);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError(err instanceof Error ? err.message : "تعذر تحميل العيادات");
      setClinics([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadClinics(debouncedQuery, controller.signal);
    return () => controller.abort();
  }, [debouncedQuery, loadClinics]);

  const filteredClinics = useMemo(() => {
    if (!selectedSpecialty) return clinics;
    const spec = SPECIALTIES.find((s) => s.label === selectedSpecialty);
    if (!spec) return clinics;
    return clinics.filter((clinic) => {
      const haystack = `${clinic.specialty} ${clinic.specialties.join(" ")}`.toLowerCase();
      return spec.keywords.some((keyword) => haystack.includes(keyword));
    });
  }, [clinics, selectedSpecialty]);

  function pickSpecialty(label: string) {
    setSelectedSpecialty((current) => (current === label ? null : label));
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetFilters() {
    setQuery("");
    setSelectedSpecialty(null);
  }

  return (
    <div>
      {/* Specialties */}
      <div id="specialties" className="scroll-mt-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="section-label">التخصصات الطبية</span>
          <h2 className="mt-2 text-2xl font-black text-ink sm:text-3xl">
            ابدأ من التخصص اللي محتاجه
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            اختر التخصص لعرض العيادات والأطباء المتاحين للحجز الفوري.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {SPECIALTIES.map((spec) => {
            const Icon = spec.icon;
            const active = selectedSpecialty === spec.label;
            return (
              <button
                key={spec.label}
                type="button"
                onClick={() => pickSpecialty(spec.label)}
                aria-pressed={active}
                className={`group flex flex-col items-center gap-3 rounded-2xl border px-3 py-5 text-center transition-all duration-200 ${
                  active
                    ? "border-brand bg-brand text-cream shadow-soft"
                    : "border-line bg-white text-ink hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-soft"
                }`}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                    active
                      ? "bg-white/15 text-brand-gold"
                      : "bg-sand text-brand group-hover:bg-brand group-hover:text-cream"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-extrabold sm:text-sm">
                  {spec.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & directory */}
      <div id="clinics" ref={resultsRef} className="mt-16 scroll-mt-24">
        <div className="card p-5 sm:p-7">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-xl font-black text-ink">
                ابحث عن عيادتك واحجز موعدك
              </h3>
              <p className="mt-1 text-sm text-muted">
                حجز إلكتروني فوري بدون إنشاء حساب — أو ابحث بالاسم أو التخصص أو
                المدينة.
              </p>
            </div>
            {selectedSpecialty && (
              <button
                type="button"
                onClick={() => setSelectedSpecialty(null)}
                className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-cream"
              >
                {selectedSpecialty}
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative mt-5">
            <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اكتب اسم العيادة أو التخصص أو المدينة..."
              className="input py-3 pr-11 pl-10"
              aria-label="البحث عن عيادة"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted hover:bg-sand hover:text-ink"
                aria-label="مسح البحث"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-ink">
            {loading ? (
              <span className="inline-flex items-center gap-2 text-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                جارٍ البحث...
              </span>
            ) : (
              <>
                العيادات المتاحة للحجز{" "}
                <span className="badge-brown">{filteredClinics.length}</span>
              </>
            )}
          </p>
          {(debouncedQuery || selectedSpecialty) && !loading && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-brand hover:underline"
            >
              إعادة ضبط البحث
            </button>
          )}
        </div>

        {error ? (
          <div className="mt-4 rounded-2xl border border-dashed border-inputline bg-white p-8 text-center">
            <p className="text-sm font-bold text-ink">{error}</p>
            <button
              type="button"
              onClick={() => void loadClinics(debouncedQuery)}
              className="btn-primary mt-4"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : loading ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="card animate-pulse p-6">
                <div className="h-11 w-11 rounded-xl bg-sand" />
                <div className="mt-4 h-5 w-40 rounded bg-sand" />
                <div className="mt-2 h-4 w-28 rounded bg-sand" />
                <div className="mt-6 h-10 w-full rounded-xl bg-sand" />
              </div>
            ))}
          </div>
        ) : filteredClinics.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-inputline bg-white p-10 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sand text-brand">
              <Stethoscope className="h-6 w-6" />
            </span>
            <h4 className="mt-4 text-base font-extrabold text-ink">
              لا توجد عيادات مطابقة حالياً
            </h4>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              {selectedSpecialty
                ? `لا توجد عيادات مسجلة في تخصص «${selectedSpecialty}» بعد. جرّب تخصصاً آخر أو اعرض كل العيادات.`
                : "لم نعثر على نتائج مطابقة لبحثك. جرّب كلمات مختلفة أو اعرض كل العيادات."}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="btn-secondary mt-5"
            >
              عرض كل العيادات
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredClinics.map((clinic) => (
              <article
                key={clinic.id}
                className="card card-hover flex flex-col p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sand text-brand">
                    <Stethoscope className="h-5 w-5" />
                  </span>
                  <span className="badge-green">حجز إلكتروني</span>
                </div>

                <h4 className="mt-4 text-lg font-black text-ink">
                  {clinic.name}
                </h4>
                <p className="mt-1 text-sm font-semibold text-brand">
                  {clinic.specialty}
                </p>

                <div className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    {clinic.address
                      ? `${clinic.address}، ${clinic.city}`
                      : clinic.city}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="badge-neutral">
                    {clinic.doctorsCount} أطباء
                  </span>
                  <span className="badge-neutral">
                    {clinic.servicesCount} خدمات
                  </span>
                </div>

                <Link
                  href={`/book/${clinic.slug}`}
                  className="btn-primary mt-5 w-full"
                >
                  احجز موعد الآن
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
