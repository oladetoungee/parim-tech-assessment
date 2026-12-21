/**
 * Display formatting for the screens. Every calendar value is read in the
 * business's one time zone. These helpers only format what the API returns;
 * the time, cost and budget rules come in step 2.
 */
export const TIME_ZONE = "Europe/London";

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  weekday: "short",
  hourCycle: "h23",
});

/** The Europe/London calendar date, clock time and weekday of a UTC instant. */
export function londonParts(iso: string | Date) {
  const p = Object.fromEntries(parts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
    minutes: Number(p.hour) * 60 + Number(p.minute),
    weekday: p.weekday as string,
  };
}

/** $880, $1.2k, $16.5k: the short form used in the week grid. */
export function formatMoneyShort(cents: number) {
  const dollars = cents / 100;
  if (Math.abs(dollars) < 1000) return `$${Math.round(dollars)}`;
  return `$${Math.round(dollars / 100) / 10}k`;
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** $1,280.00 */
export function formatMoney(cents: number) {
  return money.format(cents / 100);
}

/** $50 or $12.50: whole dollars when there are no cents. */
export function formatMoneyCompact(cents: number) {
  return cents % 100 === 0 ? `$${(cents / 100).toLocaleString("en-US")}` : formatMoney(cents);
}

/** 4h, 3.5h, 7.25h */
export function formatHours(minutes: number) {
  return `${Math.round((minutes / 60) * 100) / 100}h`;
}

/** "09:00-13:00" on one day, "19:00 (Thu) - 07:30 (Fri)" across midnight. */
export function formatShiftRange(startsAt: string, endsAt: string) {
  const start = londonParts(startsAt);
  const end = londonParts(endsAt);
  if (start.date === end.date) return `${start.time}-${end.time}`;
  return `${start.time} (${start.weekday}) - ${end.time} (${end.weekday})`;
}

/** "3d ago" style, for "Last edited". */
export function formatRelative(iso: string, now: Date = new Date()) {
  const minutes = Math.round((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/* Calendar dates as YYYY-MM-DD strings. The arithmetic runs in UTC so it never meets a clock change. */

function toUtc(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number) {
  const d = toUtc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fromUtc(d);
}

/** The Monday on or before a date. Weeks run Monday to Sunday. */
export function mondayOf(date: string) {
  const day = toUtc(date).getUTCDay(); // 0 is Sunday
  return addDays(date, -((day + 6) % 7));
}

/** Today's date in Europe/London. */
export function todayInLondon(now: Date = new Date()) {
  return londonParts(now).date;
}

export function isIsoDate(value: string | null | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && fromUtc(toUtc(value)) === value;
}

/** ISO 8601 week number, shown as "W52" in the corner of the grid. */
export function isoWeekNumber(date: string) {
  const thursday = toUtc(addDays(mondayOf(date), 3));
  const firstThursday = toUtc(addDays(mondayOf(`${thursday.getUTCFullYear()}-01-04`), 3));
  return 1 + Math.round((thursday.getTime() - firstThursday.getTime()) / (7 * 86_400_000));
}

const dayHeader = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric" });
const shortDate = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });

/** { weekday: "Mon", day: "22" } for a day column. */
export function formatDayHeader(date: string) {
  const p = Object.fromEntries(dayHeader.formatToParts(toUtc(date)).map((x) => [x.type, x.value]));
  return { weekday: p.weekday as string, day: p.day as string };
}

/** "21 Dec - 27 Dec" for a week. */
export function formatWeekRange(monday: string) {
  return `${shortDate.format(toUtc(monday))} - ${shortDate.format(toUtc(addDays(monday, 6)))}`;
}
