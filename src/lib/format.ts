const CURRENCY_SYMBOLS: Record<string, string> = {
  EGP: "ج.م",
  SAR: "ر.س",
  AED: "د.إ",
  USD: "$",
};

export function formatMoney(amount: number, currency = "EGP"): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
  return `${Math.round(amount).toLocaleString("ar-EG")} ${symbol}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString("ar-EG");
}

export function formatShortDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleDateString("ar-EG", {
    day: "numeric",
    month: "short",
  });
}

export function formatArabicDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleDateString("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatArabicTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleTimeString("ar-EG", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
