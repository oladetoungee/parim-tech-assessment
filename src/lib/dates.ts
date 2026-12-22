/*
 * Expenses happen on a calendar day, so dates are "YYYY-MM-DD" strings and months "YYYY-MM".
 * Everything here works on those strings and formats in UTC, so no timezone can shift a day.
 */

export type IsoDate = string;
export type IsoMonth = string;

const pad = (n: number) => String(n).padStart(2, "0");

/** Today in the user's own timezone, not UTC. */
export function todayLocal(now = new Date()): IsoDate {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function monthOf(date: IsoDate): IsoMonth {
  return date.slice(0, 7);
}

export function isIsoMonth(value: string | null | undefined): value is IsoMonth {
  return !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** True for a real calendar day ("2026-02-30" is false). */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function addMonths(month: IsoMonth, delta: number): IsoMonth {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

export function daysInMonth(month: IsoMonth): number {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function utc(date: IsoDate) {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

function toIso(date: Date): IsoDate {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export type CalendarDay = { date: IsoDate; day: number; inMonth: boolean };

/** Monday-first weeks covering the whole month, padded with days from the months around it. */
export function monthGrid(month: IsoMonth): CalendarDay[][] {
  const first = utc(`${month}-01`);
  const offset = (first.getUTCDay() + 6) % 7; // Monday = 0
  const cells = Math.ceil((offset + daysInMonth(month)) / 7) * 7;
  const weeks: CalendarDay[][] = [];
  for (let i = 0; i < cells; i++) {
    const date = new Date(first);
    date.setUTCDate(1 - offset + i);
    const iso = toIso(date);
    if (i % 7 === 0) weeks.push([]);
    weeks[weeks.length - 1]!.push({ date: iso, day: date.getUTCDate(), inMonth: monthOf(iso) === month });
  }
  return weeks;
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const monthLong = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const monthShort = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const dayMedium = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dayLong = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export const formatMonth = (month: IsoMonth) => monthLong.format(utc(`${month}-01`));
export const formatMonthShort = (month: IsoMonth) => monthShort.format(utc(`${month}-01`));
export const formatDate = (date: IsoDate) => dayMedium.format(utc(date));
export const formatDateLong = (date: IsoDate) => dayLong.format(utc(date));
