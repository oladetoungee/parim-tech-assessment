import { addDays, londonParts } from "@/lib/format";
import { londonRange } from "./time";

/**
 * Cost and budget rules. Money is whole cents. A shift belongs to the day,
 * week and month it starts in, in Europe/London.
 */

/** Each assignee's hourly rate times the paid hours, rounded to the cent. */
export function shiftCostCents(rateCents: number[], paidMinutes: number) {
  const hourly = rateCents.reduce((sum, rate) => sum + rate, 0);
  return Math.round((hourly * paidMinutes) / 60);
}

type CostedShift = { startsAt: Date | string; durationMinutes: number; costCents: number };

/** A day's share of the weekly budget. */
export function dailyBudgetCents(weeklyBudgetCents: number) {
  return weeklyBudgetCents / 7;
}

/** Each day's hours and cost from Monday to Sunday, and whether it's over its share of the weekly budget. */
export function summarizeWeek(monday: string, shifts: CostedShift[], weeklyBudgetCents: number) {
  const share = dailyBudgetCents(weeklyBudgetCents);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const onDay = shifts.filter((s) => londonParts(s.startsAt).date === date);
    const costCents = onDay.reduce((sum, s) => sum + s.costCents, 0);
    return {
      date,
      minutes: onDay.reduce((sum, s) => sum + s.durationMinutes, 0),
      costCents,
      overBudget: costCents > share,
    };
  });
  const totalCostCents = days.reduce((sum, d) => sum + d.costCents, 0);
  return { days, totalCostCents, overBudget: totalCostCents > weeklyBudgetCents };
}

/** The UTC range of the week that starts on `monday`. */
export function weekRange(monday: string) {
  return londonRange(monday, addDays(monday, 7));
}

/** The month a date falls in, its UTC range, and the days left after that date. */
export function monthOf(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const first = `${date.slice(0, 7)}-01`;
  const nextFirst = addDays(first, daysInMonth);
  return { month: date.slice(0, 7), ...londonRange(first, nextFirst), daysLeft: daysInMonth - day };
}

/**
 * The month's estimated spend once this shift is saved: the spend so far plus
 * its cost, or with its old cost swapped for the new one when it was already
 * counted in that month.
 */
export function estimateMonthSpend({
  spentCents,
  newCostCents,
  previousCostCents = 0,
  previousInSameMonth = false,
}: {
  spentCents: number;
  newCostCents: number;
  previousCostCents?: number;
  previousInSameMonth?: boolean;
}) {
  return spentCents + newCostCents - (previousInSameMonth ? previousCostCents : 0);
}
