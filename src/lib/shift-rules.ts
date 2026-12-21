// The time, cost and budget rules. Pure functions, shared by the UI, the mock
// API and (in step 2) the Route Handlers.
import {
  addDays,
  fromLondon,
  isDateString,
  isTimeString,
  londonDate,
  londonMinuteOfDay,
  londonTime,
  minutesBetween,
  monthOf,
  weekDates,
} from "./time";

export const MAX_SHIFT_MINUTES = 16 * 60;
export const NOTES_MAX = 120;

/** Characters as a person counts them, so an emoji is one. */
export function countCharacters(text: string): number {
  let count = 0;
  for (const _ of new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text)) count++;
  return count;
}

export type ShiftTimes = {
  startsAt: Date;
  endsAt: Date;
  breakStart: Date | null;
  breakEnd: Date | null;
};

export type TimeFields = {
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  hasBreak: boolean;
  breakStart: string;
  breakEnd: string;
};

export type TimeField = keyof TimeFields;

export type ResolvedTimes =
  | { ok: true; times: ShiftTimes }
  | { ok: false; errors: Partial<Record<TimeField, string>> };

const MISSING_TIME = "Pick a time";
const MISSING_DATE = "Pick a date";
const NO_SUCH_TIME = "This time doesn't exist: the clocks go forward";

/** The first instant at or after `after` whose London wall clock reads `time`. */
function nextOccurrence(after: Date, time: string): Date | null {
  const day = londonDate(after);
  const sameDay = fromLondon(day, time);
  // Skipped by the clocks today, and still ahead of us today: it doesn't exist.
  if (!sameDay && time > londonTime(after)) return null;
  if (sameDay && sameDay.getTime() >= after.getTime()) return sameDay;
  return fromLondon(addDays(day, 1), time);
}

/**
 * Turns London dates and wall-clock times into instants and checks the time rules:
 * the times exist, the end is after the start, the shift is at most 16 hours and
 * a break sits fully inside it. A break may cross midnight.
 */
export function resolveShiftTimes(v: TimeFields): ResolvedTimes {
  const errors: Partial<Record<TimeField, string>> = {};

  if (!isTimeString(v.startTime)) errors.startTime = MISSING_TIME;
  if (!isDateString(v.startDate)) errors.startDate = MISSING_DATE;
  if (!isTimeString(v.endTime)) errors.endTime = MISSING_TIME;
  if (!isDateString(v.endDate)) errors.endDate = MISSING_DATE;
  if (v.hasBreak) {
    if (!isTimeString(v.breakStart)) errors.breakStart = MISSING_TIME;
    if (!isTimeString(v.breakEnd)) errors.breakEnd = MISSING_TIME;
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  const startsAt = fromLondon(v.startDate, v.startTime);
  const endsAt = fromLondon(v.endDate, v.endTime);
  if (!startsAt) errors.startTime = NO_SUCH_TIME;
  if (!endsAt) errors.endTime = NO_SUCH_TIME;
  if (!startsAt || !endsAt) return { ok: false, errors };

  const minutes = minutesBetween(startsAt, endsAt);
  if (minutes <= 0) return { ok: false, errors: { endTime: "End must be after the start" } };
  if (minutes > MAX_SHIFT_MINUTES) {
    return { ok: false, errors: { endTime: "A shift can be at most 16 hours" } };
  }

  if (!v.hasBreak) return { ok: true, times: { startsAt, endsAt, breakStart: null, breakEnd: null } };

  const breakStart = nextOccurrence(startsAt, v.breakStart);
  if (!breakStart) return { ok: false, errors: { breakStart: NO_SUCH_TIME } };
  const breakEnd = nextOccurrence(new Date(breakStart.getTime() + 60_000), v.breakEnd);
  if (!breakEnd) return { ok: false, errors: { breakEnd: NO_SUCH_TIME } };
  if (breakStart.getTime() >= endsAt.getTime()) {
    return { ok: false, errors: { breakStart: "The break must start during the shift" } };
  }
  if (breakEnd.getTime() > endsAt.getTime()) {
    return { ok: false, errors: { breakEnd: "The break must end before the shift does" } };
  }
  return { ok: true, times: { startsAt, endsAt, breakStart, breakEnd } };
}

type Instant = Date | string;

/** Real minutes worked minus the break. Clock changes count, so 22:00–06:00 is 7h in March. */
export function paidMinutes(s: {
  startsAt: Instant;
  endsAt: Instant;
  breakStart: Instant | null;
  breakEnd: Instant | null;
}): number {
  const worked = minutesBetween(s.startsAt, s.endsAt);
  const rest = s.breakStart && s.breakEnd ? minutesBetween(s.breakStart, s.breakEnd) : 0;
  return Math.max(0, worked - rest);
}

/** Each person's rate × paid hours, in whole cents. */
export function shiftCostCents(minutes: number, ratesCents: number[]): number {
  return ratesCents.reduce((sum, rate) => sum + Math.round((rate * minutes) / 60), 0);
}

/** Two shifts overlap when one starts before the other ends. Back to back is fine. */
export function overlaps(a: { startsAt: Instant; endsAt: Instant }, b: { startsAt: Instant; endsAt: Instant }) {
  const t = (x: Instant) => new Date(x).getTime();
  return t(a.startsAt) < t(b.endsAt) && t(b.startsAt) < t(a.endsAt);
}

/** A shift belongs to the London day it starts on. */
export function shiftDay(s: { startsAt: Instant }): string {
  return londonDate(s.startsAt);
}

/** The card's top stripe. */
export type ShiftStatus = "open" | "confirmed" | "pending";

export function shiftStatus(s: { isOpen: boolean; assignees: { status: "pending" | "confirmed" }[] }): ShiftStatus {
  if (s.isOpen || s.assignees.length === 0) return "open";
  return s.assignees.every((a) => a.status === "confirmed") ? "confirmed" : "pending";
}

/** A day's share of the weekly budget. */
export function dayBudgetCents(weeklyBudgetCents: number): number {
  return Math.round(weeklyBudgetCents / 7);
}

/** Each day's hours, cost and whether it's over its share, and the week's total. */
export function summarizeWeek(
  monday: string,
  shifts: { startsAt: Instant; paidMinutes: number; costCents: number }[],
  weeklyBudgetCents: number,
) {
  const share = dayBudgetCents(weeklyBudgetCents);
  const days = weekDates(monday).map((date) => {
    const mine = shifts.filter((s) => shiftDay(s) === date);
    const costCents = mine.reduce((sum, s) => sum + s.costCents, 0);
    return {
      date,
      paidMinutes: mine.reduce((sum, s) => sum + s.paidMinutes, 0),
      costCents,
      budgetCents: share,
      overBudget: costCents > share,
    };
  });
  return {
    days,
    totalCostCents: days.reduce((sum, d) => sum + d.costCents, 0),
    budgetCents: weeklyBudgetCents,
  };
}

/**
 * The month's estimated spend with this shift saved: the month's spend plus the
 * shift's cost, or with its old cost swapped for the new one when editing a shift
 * that already counts toward this month. A shift counts toward the month it starts in.
 */
export function estimateMonthCents(input: {
  month: string;
  spentCents: number;
  newCostCents: number;
  previous?: { startsAt: Instant; costCents: number } | null;
}): number {
  const previousInMonth =
    input.previous && monthOf(londonDate(input.previous.startsAt)) === input.month ? input.previous.costCents : 0;
  return Math.max(0, input.spentCents - previousInMonth) + input.newCostCents;
}

/** Wall-clock minutes on the day's grid, so a card sits where its clock time reads. */
export function gridPlacement(s: { startsAt: Instant; endsAt: Instant }) {
  const day = shiftDay(s);
  const start = londonMinuteOfDay(s.startsAt);
  const endsSameDay = londonDate(s.endsAt) === day;
  const end = endsSameDay ? londonMinuteOfDay(s.endsAt) : 24 * 60;
  return { start, end: Math.max(end, start), endsSameDay };
}

/**
 * Side-by-side lanes for cards that overlap on the same day. Cards are at least
 * `minMinutes` tall on screen, so that is used as their extent.
 */
export function layoutLanes<T extends { id: string; start: number; end: number }>(items: T[], minMinutes = 0) {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
  const result = new Map<string, { lane: number; lanes: number }>();
  let cluster: { id: string; lane: number }[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -Infinity;

  const close = () => {
    for (const c of cluster) result.set(c.id, { lane: c.lane, lanes: laneEnds.length });
    cluster = [];
    laneEnds = [];
  };

  for (const item of sorted) {
    const end = Math.max(item.end, item.start + minMinutes);
    if (cluster.length && item.start >= clusterEnd) close();
    clusterEnd = cluster.length ? Math.max(clusterEnd, end) : end;
    let lane = laneEnds.findIndex((e) => e <= item.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else laneEnds[lane] = end;
    cluster.push({ id: item.id, lane });
  }
  close();
  return result;
}
