import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  tone?: "dark" | "light";
  withTagline?: boolean;
}

/**
 * CLINOVA brand mark: minimal medical cross in primary brown with a gold accent,
 * paired with a clean uppercase wordmark. `tone="light"` is for dark surfaces.
 */
export default function BrandLogo({
  size = "md",
  tone = "dark",
  withTagline,
}: BrandLogoProps) {
  const box =
    size === "sm" ? "h-9 w-9" : size === "lg" ? "h-12 w-12" : "h-10 w-10";
  const icon = size === "lg" ? "h-6 w-6" : "h-5 w-5";
  const text =
    size === "sm" ? "text-[15px]" : size === "lg" ? "text-2xl" : "text-lg";
  const showTagline = withTagline ?? size !== "sm";
  const textColor = tone === "light" ? "text-ondark" : "text-ink";
  const subColor = tone === "light" ? "text-ondark/60" : "text-muted";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`${box} relative flex shrink-0 items-center justify-center rounded-xl bg-brand text-cream shadow-sm ring-1 ring-brand-coffee/25`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={icon}
          aria-hidden="true"
        >
          <path
            d="M12 5.2v13.6M5.2 12h13.6"
            stroke="currentColor"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <circle cx="18.6" cy="18.6" r="2.2" fill="#C9A24B" />
        </svg>
      </span>
      <span className="leading-tight">
        <span
          dir="ltr"
          className={`block ${text} font-black tracking-[0.16em] ${textColor}`}
        >
          CLINOVA
        </span>
        {showTagline && (
          <span
            dir="ltr"
            className={`mt-0.5 block text-[9.5px] font-semibold tracking-wide ${subColor}`}
          >
            Smart Clinic Management System
          </span>
        )}
      </span>
    </span>
  );
}
