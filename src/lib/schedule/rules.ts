import { CATEGORIES, getCategory } from "./categories";
import { daysInMonth } from "./dates";
import type { CategoryKey, Schedule } from "./types";

/* The booking rules from doc/plan.md as pure functions. Dates are YYYY-MM-DD,
   so plain text comparison is date order. */

export type Range = { startDate: string; endDate: string };
export type Booking = Range & { category: CategoryKey };
export type RuleError = { field: "startDate" | "endDate"; message: string };

export const MAX_DAYS = 14;
const DAY_MS = 86_400_000;

/** Days in a range, counting both ends. */
export function dayCount({ startDate, endDate }: Range) {
  return (Date.parse(endDate) - Date.parse(startDate)) / DAY_MS + 1;
}

export function overlaps(a: Range, b: Range) {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}

/** The 3 blocking rules. `others` are the same person's entries, without the one being edited. */
export function checkEntry(entry: Range, others: Range[]): RuleError | null {
  if (entry.endDate < entry.startDate) {
    return { field: "endDate", message: "End date must be on or after the start date." };
  }
  if (dayCount(entry) > MAX_DAYS) {
    return { field: "endDate", message: `An entry can be at most ${MAX_DAYS} days.` };
  }
  if (others.some((other) => overlaps(entry, other))) {
    return { field: "startDate", message: "This overlaps another entry for this person." };
  }
  return null;
}

export function monthRange(month: string): Range {
  return { startDate: `${month}-01`, endDate: `${month}-${String(daysInMonth(month)).padStart(2, "0")}` };
}

/** Days of the booking that fall inside the month. */
function daysInside(booking: Range, month: string) {
  const range = monthRange(month);
  if (!overlaps(booking, range)) return 0;
  return dayCount({
    startDate: booking.startDate > range.startDate ? booking.startDate : range.startDate,
    endDate: booking.endDate < range.endDate ? booking.endDate : range.endDate,
  });
}

export function hoursInMonth(bookings: Booking[], month: string) {
  return bookings.reduce((sum, booking) => sum + daysInside(booking, month) * getCategory(booking.category).hoursPerDay, 0);
}

/** Rule 5. No contract never warns. */
export function isOverContract(hours: number, contractedHours: number | null) {
  return contractedHours !== null && hours > contractedHours;
}

/** Month hours by category, in the fixed category order, leaving out zeros. */
export function summarize(bookings: Booking[], month: string): Schedule["summary"] {
  const byCategory = CATEGORIES.map((category) => ({
    category: category.key,
    hours: hoursInMonth(
      bookings.filter((booking) => booking.category === category.key),
      month,
    ),
  })).filter((row) => row.hours > 0);
  return { totalHours: byCategory.reduce((sum, row) => sum + row.hours, 0), byCategory };
}
