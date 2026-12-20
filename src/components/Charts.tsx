import React from "react";

export interface BarDatum {
  label: string;
  value: number;
}

export function BarChart({
  data,
  color = "#7B5238",
  height = 180,
  formatValue,
}: {
  data: BarDatum[];
  color?: string;
  height?: number;
  formatValue?: (value: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div dir="rtl">
      <div className="flex items-end gap-2 sm:gap-3" style={{ height }}>
        {data.map((d) => {
          const pct = Math.round((d.value / max) * 100);
          return (
            <div
              key={d.label}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              title={`${d.label}: ${formatValue ? formatValue(d.value) : d.value}`}
            >
              <span className="text-[11px] font-bold text-muted">
                {formatValue ? formatValue(d.value) : d.value}
              </span>
              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  className="w-full max-w-[38px] rounded-t-lg transition-all duration-500"
                  style={{
                    height: `${Math.max(pct, d.value > 0 ? 6 : 2)}%`,
                    backgroundColor: color,
                    opacity: d.value > 0 ? 1 : 0.25,
                  }}
                />
              </div>
              <span className="w-full truncate text-center text-[10px] font-semibold text-muted">
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  segments,
  size = 164,
  thickness = 16,
  centerValue,
  centerLabel,
}: {
  segments: DonutSegment[];
  size?: number;
  thickness?: number;
  centerValue?: string;
  centerLabel?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const visible = segments.filter((s) => s.value > 0);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
      <div
        className="relative shrink-0"
        style={{ width: size, height: size }}
        role="img"
        aria-label={segments
          .map((s) => `${s.label}: ${s.value}`)
          .join("، ")}
      >
        <svg viewBox="0 0 120 120" className="h-full w-full">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#EFE5DA"
            strokeWidth={thickness}
          />
          {total > 0 &&
            visible.map((segment) => {
              const length = (segment.value / total) * circumference;
              const dashOffset = -offset;
              offset += length;
              return (
                <circle
                  key={segment.label}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth={thickness}
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 60 60)"
                />
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-ink">
            {centerValue ?? total}
          </span>
          {centerLabel && (
            <span className="text-[11px] font-semibold text-muted">
              {centerLabel}
            </span>
          )}
        </div>
      </div>

      <ul className="w-full space-y-2.5">
        {segments.map((segment) => {
          const pct = total > 0 ? Math.round((segment.value / total) * 100) : 0;
          return (
            <li
              key={segment.label}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="flex items-center gap-2 font-semibold text-ink">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: segment.color }}
                />
                {segment.label}
              </span>
              <span className="whitespace-nowrap text-xs font-bold text-muted">
                {segment.value} <span className="font-semibold">({pct}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export interface ProgressItem {
  label: string;
  value: number;
  sublabel?: string;
}

export function ProgressList({
  items,
  color = "#7B5238",
  formatValue,
}: {
  items: ProgressItem[];
  color?: string;
  formatValue?: (value: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-bold text-ink">
              {item.label}
              {item.sublabel && (
                <span className="mr-2 text-xs font-medium text-muted">
                  {item.sublabel}
                </span>
              )}
            </span>
            <span className="shrink-0 text-xs font-bold text-muted">
              {formatValue ? formatValue(item.value) : item.value}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(4, Math.round((item.value / max) * 100))}%`,
                backgroundColor: color,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
