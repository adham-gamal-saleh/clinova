"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Menu, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const NAV_LINKS = [
  { href: "#specialties", label: "التخصصات" },
  { href: "#doctors", label: "الأطباء" },
  { href: "#clinics", label: "احجز موعد" },
  { href: "#why", label: "لماذا CLINOVA" },
  { href: "#pricing", label: "الباقات" },
  { href: "#contact", label: "تواصل معنا" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all ${
        scrolled
          ? "border-line bg-cream/95 shadow-soft backdrop-blur-md"
          : "border-transparent bg-cream/80 backdrop-blur"
      }`}
    >
      <div className="container-page flex items-center justify-between gap-4 py-3.5">
        <Link href="/" aria-label="CLINOVA — الصفحة الرئيسية">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-bold text-muted lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-brand"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link href="/login" className="btn-secondary">
            دخول العيادة
          </Link>
          <Link href="/register" className="btn-primary">
            ابدأ الآن
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="icon-btn border border-line bg-white text-ink lg:hidden"
          aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-cream lg:hidden">
          <nav className="container-page flex flex-col gap-1 py-4">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-bold text-ink transition hover:bg-sand"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-line pt-4">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="btn-secondary w-full"
              >
                دخول العيادة
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="btn-primary w-full"
              >
                ابدأ الآن
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
