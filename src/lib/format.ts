const LOCALE = "de-DE";

const currency = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "EUR" });
const dateLong = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const dateShort = new Intl.DateTimeFormat(LOCALE, { day: "2-digit", month: "2-digit", year: "numeric" });
const dateCompact = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short" });
const weekday = new Intl.DateTimeFormat(LOCALE, { weekday: "long", day: "numeric", month: "long" });
const time = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit" });
const relative = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });

/** Beträge werden intern in Cent gespeichert. */
export const formatCurrency = (cents: number) => currency.format(cents / 100);
export const formatDate = (iso: string) => dateLong.format(new Date(iso));
export const formatDateShort = (iso: string) => dateShort.format(new Date(iso));
export const formatDateCompact = (iso: string) => dateCompact.format(new Date(iso));
export const formatWeekday = (date: Date) => weekday.format(date);
export const formatTime = (iso: string) => time.format(new Date(iso));

const DAY = 86_400_000;

export function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Ganze Kalendertage bis zum Datum (negativ = überfällig). */
export function daysUntil(iso: string, now = new Date()) {
  return Math.round((startOfDay(new Date(iso)).getTime() - startOfDay(now).getTime()) / DAY);
}

export function formatDaysUntil(iso: string, now = new Date()) {
  const days = daysUntil(iso, now);
  if (days === 0) return "heute";
  if (days === 1) return "morgen";
  if (days === -1) return "gestern";
  if (days < 0) return `seit ${Math.abs(days)} Tagen überfällig`;
  return `in ${days} Tagen`;
}

export function formatRelative(iso: string, now = new Date()) {
  const diff = new Date(iso).getTime() - now.getTime();
  const abs = Math.abs(diff);
  if (abs < 60_000) return "gerade eben";
  if (abs < 3_600_000) return relative.format(Math.round(diff / 60_000), "minute");
  if (abs < DAY) return relative.format(Math.round(diff / 3_600_000), "hour");
  if (abs < 7 * DAY) return relative.format(Math.round(diff / DAY), "day");
  return formatDate(iso);
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toLocaleString(LOCALE, { maximumFractionDigits: value < 10 ? 1 : 0 })} ${units[unit]}`;
}

export function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function addMonths(date: Date, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function greetingFor(date: Date) {
  const h = date.getHours();
  if (h < 5) return "Gute Nacht";
  if (h < 11) return "Guten Morgen";
  if (h < 17) return "Guten Tag";
  if (h < 22) return "Guten Abend";
  return "Gute Nacht";
}
