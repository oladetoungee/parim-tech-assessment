// Dates and times for one business time zone. Instants are stored in UTC; days,
// weeks and months are worked out in Europe/London. A "date" here is a
// London calendar date written YYYY-MM-DD, and a "time" is a wall-clock HH:mm.

export const TIME_ZONE = "Europe/London";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const partsFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export type LondonParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

export function londonParts(instant: Date | string | number): LondonParts {
  const parts: Record<string, number> = {};
  for (const p of partsFormat.formatToParts(new Date(instant))) {
    if (p.type !== "literal") parts[p.type] = Number(p.value);
  }
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The London calendar date of an instant, as YYYY-MM-DD. */
export function londonDate(instant: Date | string | number): string {
  const p = londonParts(instant);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** The London wall-clock time of an instant, as HH:mm. */
export function londonTime(instant: Date | string | number): string {
  const p = londonParts(instant);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** Minutes since London midnight, by the wall clock. */
export function londonMinuteOfDay(instant: Date | string | number): number {
  const p = londonParts(instant);
  return p.hour * 60 + p.minute;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isDateString(value: string): boolean {
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

export function isTimeString(value: string): boolean {
  return TIME_RE.test(value);
}

/**
 * The instant a London wall-clock date and time names.
 * Returns null when the time doesn't exist (the hour skipped in March).
 * When the time happens twice (the hour repeated in October), returns the first.
 */
export function fromLondon(date: string, time: string): Date | null {
  if (!isDateString(date) || !isTimeString(time)) return null;
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  const candidates = new Set<number>();
  for (const probe of [asUtc - DAY, asUtc, asUtc + DAY]) {
    candidates.add(asUtc - offsetMinutes(probe) * MINUTE);
  }
  const matches = [...candidates]
    .filter((t) => {
      const p = londonParts(t);
      return p.year === y && p.month === mo && p.day === d && p.hour === h && p.minute === mi;
    })
    .sort((a, b) => a - b);
  return matches.length ? new Date(matches[0]) : null;
}

/** London's offset from UTC at an instant, in minutes (0 in winter, 60 in summer). */
export function offsetMinutes(instant: Date | number): number {
  const t = typeof instant === "number" ? instant : instant.getTime();
  const p = londonParts(t);
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((wall - Math.floor(t / 1000) * 1000) / MINUTE);
}

/** Add whole calendar days to a date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

/** 0 for Monday through 6 for Sunday. */
export function weekdayIndex(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/** The Monday on or before a date. Weeks run Monday to Sunday. */
export function mondayOf(date: string): string {
  return addDays(date, -weekdayIndex(date));
}

/** The seven dates of the week that starts on a Monday. */
export function weekDates(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** ISO 8601 week number. */
export function isoWeek(date: string): number {
  const thursday = addDays(mondayOf(date), 3);
  const [y] = thursday.split("-").map(Number);
  const jan4 = `${y}-01-04`;
  const firstThursday = addDays(mondayOf(jan4), 3);
  return Math.round(daysBetween(firstThursday, thursday) / 7) + 1;
}

/** Whole days from one date to another. */
export function daysBetween(from: string, to: string): number {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(to) - toUtc(from)) / DAY);
}

/** The YYYY-MM month a date falls in. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Days left in the month after today, counting today. 0 once the month is over. */
export function daysLeftInMonth(today: string, month: string): number {
  if (monthOf(today) > month) return 0;
  if (monthOf(today) < month) return daysInMonth(month);
  return daysInMonth(month) - Number(today.slice(8, 10)) + 1;
}

/** Real minutes between two instants, so clock changes count. */
export function minutesBetween(start: Date | string, end: Date | string): number {
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / MINUTE);
}

/** "4h", "3.5h", "12.25h". */
export function formatHours(minutes: number): string {
  const hours = Math.round((minutes / 60) * 100) / 100;
  return `${hours}h`;
}

const weekdayShort = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const dayMonthYear = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const weekdayLong = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const utcNoon = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
};

/** "Mon" */
export const formatWeekday = (date: string) => weekdayShort.format(utcNoon(date));
/** "22 Dec" */
export const formatDayMonth = (date: string) => dayMonth.format(utcNoon(date));
/** "22 Dec 2026" */
export const formatDate = (date: string) => dayMonthYear.format(utcNoon(date));
/** "Monday 22 December" */
export const formatLongDate = (date: string) => weekdayLong.format(utcNoon(date));
/** The day of the month, "22" */
export const dayOfMonth = (date: string) => Number(date.slice(8, 10));

/** "21 – 27 Dec 2026", or "29 Dec 2026 – 4 Jan 2027" across years. */
export function formatWeekRange(monday: string): string {
  const sunday = addDays(monday, 6);
  if (monday.slice(0, 4) !== sunday.slice(0, 4)) return `${formatDate(monday)} – ${formatDate(sunday)}`;
  if (monday.slice(0, 7) !== sunday.slice(0, 7)) return `${formatDayMonth(monday)} – ${formatDate(sunday)}`;
  return `${dayOfMonth(monday)} – ${formatDate(sunday)}`;
}

/** "3d ago", "5m ago", "just now". */
export function formatRelative(from: Date | string, now: Date): string {
  const minutes = Math.floor((now.getTime() - new Date(from).getTime()) / MINUTE);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
