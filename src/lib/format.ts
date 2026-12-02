const TIME_ZONE = "Asia/Kolkata";

export function todayISO(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function monthRange(today = todayISO()) {
  const [year, month] = today.split("-").map(Number);
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const end = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  return { start, end, label: formatMonth(start) };
}

export function asNumber(value: unknown) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function rupees(value: unknown) {
  return Math.round(asNumber(value) * 100) / 100;
}

export function asRate(value: unknown) {
  return Math.round(asNumber(value) * 1000) / 1000;
}

export function isOpen(outstanding: number) {
  return outstanding >= 0.01;
}

/** Interest for a full month on the money still outstanding. */
export function monthlyInterest(outstanding: number, ratePercent: number) {
  if (outstanding <= 0 || ratePercent <= 0) return 0;
  const paise = Math.round((Math.round(outstanding * 100) * ratePercent) / 100);
  return paise / 100;
}

export function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatRate(rate: number) {
  const text = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 3,
  }).format(rate);
  return `${text}%`;
}

/** Same calendar day, shifted by whole months. A 31st becomes the last day of a shorter month. */
export function addMonths(iso: string, count: number) {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  const monthIndex = month - 1 + count;
  const nextYear = year + Math.floor(monthIndex / 12);
  const nextMonthIndex = ((monthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(nextYear, nextMonthIndex + 1, 0)).getUTCDate();
  const dueDay = Math.min(day, lastDay);
  const nextMonth = String(nextMonthIndex + 1).padStart(2, "0");
  const nextDay = String(dueDay).padStart(2, "0");
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

export function formatDayMonth(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatDate(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatMonth(iso: string) {
  const [year, month] = iso.slice(0, 10).split("-").map(Number);
  if (!year || !month) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function paymentLabel(kind: "interest" | "principal" | "partial") {
  if (kind === "interest") return "Interest";
  if (kind === "partial") return "Partial";
  return "Overall";
}

export function placementLabel(
  placement: "self" | "other" | null,
  placementName: string | null,
) {
  if (placement === "self") return "For self";
  if (placement === "other") {
    return placementName ? `For ${placementName}` : "For someone else";
  }
  return null;
}

export function firstQuery(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function safeErrorMessage(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Could not open the database.";
  return message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgresql://…");
}

export function asDate(value: unknown) {
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
}
