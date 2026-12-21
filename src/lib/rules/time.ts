import { addDays, londonParts } from "@/lib/format";

/**
 * Time rules. The business runs on Europe/London time: the manager types
 * wall-clock dates and times, and the server stores UTC instants.
 * Paid time is real elapsed time, so clock changes are counted as they happen.
 */

export const MAX_SHIFT_MINUTES = 16 * 60;

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * The UTC instant of a Europe/London wall-clock time, or null when that time
 * doesn't exist (the hour skipped when clocks go forward in March).
 * An hour that happens twice (when clocks go back in October) gives the first one.
 */
export function londonToUtc(date: string, time: string): Date | null {
  const wall = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(wall)) return null;
  // London is UTC+1 in summer and UTC+0 in winter, so the instant is one of these two.
  // The summer reading is an hour earlier, so checking it first picks the first occurrence.
  for (const offsetHours of [1, 0]) {
    const instant = new Date(wall - offsetHours * HOUR_MS);
    const local = londonParts(instant);
    if (local.date === date && local.time === time) return instant;
  }
  return null;
}

/** Whole minutes from one instant to another. */
export function minutesBetween(from: Date, to: Date) {
  return Math.round((to.getTime() - from.getTime()) / MINUTE_MS);
}

export type ShiftTimes = {
  startsAt: Date;
  endsAt: Date;
  breakStart: Date | null;
  breakEnd: Date | null;
};

/** Paid minutes: the real time between start and end, minus the break. */
export function paidMinutes({ startsAt, endsAt, breakStart, breakEnd }: ShiftTimes) {
  const breakMinutes = breakStart && breakEnd ? minutesBetween(breakStart, breakEnd) : 0;
  return minutesBetween(startsAt, endsAt) - breakMinutes;
}

export type ShiftTimesInput = {
  startDate: string;
  startTime: string;
  sameDay: boolean;
  endDate: string;
  endTime: string;
  hasBreak: boolean;
  breakStart: string;
  breakEnd: string;
};

type TimeField = "startTime" | "endTime" | "endDate" | "breakStart" | "breakEnd";
export type TimeIssue = { path: TimeField; message: string };

export type ResolvedShiftTimes =
  | { ok: true; times: ShiftTimes; paidMinutes: number }
  | { ok: false; issues: TimeIssue[] };

const MISSING_TIME = "This time doesn't exist that day: the clocks go forward";

/**
 * The first moment at or after `after` when the London clock shows `time`,
 * looking on `date` and the day after. A break is typed as times only, so this
 * places it inside the shift, including a break that crosses midnight.
 */
function nextOccurrence(date: string, time: string, after: Date): Date | null {
  for (const day of [date, addDays(date, 1)]) {
    const instant = londonToUtc(day, time);
    if (instant && instant >= after) return instant;
  }
  return null;
}

/**
 * Turns what the manager typed into UTC instants and checks the time rules:
 * every time exists, the end is after the start, the shift is 16h at most,
 * and the break, when there is one, sits inside the shift.
 * Expects well-formed dates (YYYY-MM-DD) and times (HH:mm).
 */
export function resolveShiftTimes(input: ShiftTimesInput): ResolvedShiftTimes {
  const issues: TimeIssue[] = [];
  const endDate = input.sameDay ? input.startDate : input.endDate;

  const startsAt = londonToUtc(input.startDate, input.startTime);
  const endsAt = londonToUtc(endDate, input.endTime);
  if (!startsAt) issues.push({ path: "startTime", message: MISSING_TIME });
  if (!endsAt) issues.push({ path: "endTime", message: MISSING_TIME });
  if (!startsAt || !endsAt) return { ok: false, issues };

  if (endsAt <= startsAt) {
    const hint = input.sameDay ? ". Untick Same day for a shift that ends the next day" : "";
    return { ok: false, issues: [{ path: input.sameDay ? "endTime" : "endDate", message: `The end must be after the start${hint}` }] };
  }
  if (minutesBetween(startsAt, endsAt) > MAX_SHIFT_MINUTES) {
    return { ok: false, issues: [{ path: "endTime", message: "A shift can be 16 hours at most" }] };
  }

  let breakStart: Date | null = null;
  let breakEnd: Date | null = null;
  if (input.hasBreak) {
    breakStart = nextOccurrence(input.startDate, input.breakStart, startsAt);
    breakEnd = breakStart ? nextOccurrence(londonParts(breakStart).date, input.breakEnd, breakStart) : null;
    if (!breakStart || breakStart >= endsAt) {
      issues.push({ path: "breakStart", message: "The break must start inside the shift" });
    } else if (!breakEnd || breakEnd <= breakStart || breakEnd > endsAt) {
      issues.push({ path: "breakEnd", message: "The break must end after it starts and inside the shift" });
    }
  }
  if (issues.length > 0) return { ok: false, issues };

  const times = { startsAt, endsAt, breakStart, breakEnd };
  return { ok: true, times, paidMinutes: paidMinutes(times) };
}

/** The UTC range of a Europe/London calendar span: from midnight on `from` to midnight on `to`. */
export function londonRange(from: string, to: string) {
  // Midnight always exists in London: the clocks change at 01:00 and 02:00.
  return { start: londonToUtc(from, "00:00") as Date, end: londonToUtc(to, "00:00") as Date };
}
