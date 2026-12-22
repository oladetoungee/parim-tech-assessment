/* Display helpers for YYYY-MM months and YYYY-MM-DD dates, all in UTC so
   no time zone can shift a day. */

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return { year, index: monthNumber - 1 };
}

function toIso(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function monthOf(date: string) {
  return date.slice(0, 7);
}

export function daysInMonth(month: string) {
  const { year, index } = parseMonth(month);
  return new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
}

export function monthDays(month: string) {
  const { year, index } = parseMonth(month);
  return Array.from({ length: daysInMonth(month) }, (_, i) => {
    const date = new Date(Date.UTC(year, index, i + 1));
    const weekday = date.getUTCDay();
    return { date: toIso(date), day: i + 1, weekday: WEEKDAYS[weekday], weekend: weekday === 0 || weekday === 6 };
  });
}

export function shiftMonth(month: string, delta: number) {
  const { year, index } = parseMonth(month);
  return toIso(new Date(Date.UTC(year, index + delta, 1))).slice(0, 7);
}

export function withMonthIndex(month: string, index: number) {
  const { year } = parseMonth(month);
  return `${year}-${String(index + 1).padStart(2, "0")}`;
}

export function monthName(month: string) {
  return MONTHS[parseMonth(month).index];
}

export function monthYear(month: string) {
  return parseMonth(month).year;
}

/** "8 April 2023" split into parts so the day and year can be bold. */
export function dateParts(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return { day, month: MONTHS[month - 1], year };
}
