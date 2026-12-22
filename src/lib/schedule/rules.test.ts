import { describe, expect, it } from "vitest";
import { checkEntry, dayCount, hoursInMonth, isOverContract, monthRange, overlaps, summarize, type Booking } from "./rules";

const range = (startDate: string, endDate: string) => ({ startDate, endDate });
const booking = (category: Booking["category"], startDate: string, endDate: string): Booking => ({
  category,
  startDate,
  endDate,
});

describe("dayCount", () => {
  it.each([
    ["one day", "2026-04-08", "2026-04-08", 1],
    ["both ends count", "2026-04-08", "2026-04-12", 5],
    ["across a month", "2026-01-30", "2026-02-02", 4],
    ["leap February", "2024-02-28", "2024-03-01", 3],
    ["common February", "2023-02-28", "2023-03-01", 2],
  ])("%s", (_, start, end, days) => {
    expect(dayCount(range(start, end))).toBe(days);
  });
});

describe("overlaps", () => {
  it.each([
    ["same day", range("2026-04-08", "2026-04-08"), range("2026-04-08", "2026-04-08"), true],
    ["touching ends", range("2026-04-01", "2026-04-05"), range("2026-04-05", "2026-04-09"), true],
    ["inside", range("2026-04-01", "2026-04-10"), range("2026-04-03", "2026-04-04"), true],
    ["day after", range("2026-04-01", "2026-04-05"), range("2026-04-06", "2026-04-09"), false],
    ["before", range("2026-04-06", "2026-04-09"), range("2026-04-01", "2026-04-05"), false],
  ])("%s", (_, a, b, expected) => {
    expect(overlaps(a, b)).toBe(expected);
  });
});

describe("checkEntry", () => {
  const vacation = range("2026-04-03", "2026-04-04");

  it.each([
    ["valid", range("2026-04-08", "2026-04-12"), [vacation], null],
    ["end before start", range("2026-04-12", "2026-04-08"), [], "endDate"],
    ["14 days passes", range("2026-04-01", "2026-04-14"), [], null],
    ["15 days fails", range("2026-04-01", "2026-04-15"), [], "endDate"],
    ["overlaps vacation", range("2026-04-04", "2026-04-06"), [vacation], "startDate"],
    ["no other entries", range("2026-04-04", "2026-04-06"), [], null],
    ["end before start wins over overlap", range("2026-04-04", "2026-04-03"), [vacation], "endDate"],
  ])("%s", (_, entry, others, field) => {
    expect(checkEntry(entry, others)?.field ?? null).toBe(field);
  });
});

describe("monthRange", () => {
  it.each([
    ["2024-02", "2024-02-29"],
    ["2023-02", "2023-02-28"],
    ["2026-04", "2026-04-30"],
    ["2026-12", "2026-12-31"],
  ])("%s ends on %s", (month, end) => {
    expect(monthRange(month)).toEqual({ startDate: `${month}-01`, endDate: end });
  });
});

describe("hoursInMonth", () => {
  it.each([
    ["nothing booked", [], 0],
    ["full day for 5 days", [booking("full-day", "2026-04-08", "2026-04-12")], 40],
    ["mornings and evenings", [booking("morning", "2026-04-01", "2026-04-02"), booking("evening", "2026-04-03", "2026-04-03")], 12],
    ["remote is 8 hours", [booking("remote", "2026-04-04", "2026-04-04")], 8],
    ["vacation is 0 hours", [booking("vacation", "2026-04-01", "2026-04-10")], 0],
    ["weekends count", [booking("full-day", "2026-04-04", "2026-04-05")], 16],
    ["cut at the month start", [booking("full-day", "2026-03-29", "2026-04-02")], 16],
    ["cut at the month end", [booking("full-day", "2026-04-29", "2026-05-03")], 16],
    ["another month", [booking("full-day", "2026-05-01", "2026-05-03")], 0],
  ])("%s", (_, bookings, hours) => {
    expect(hoursInMonth(bookings, "2026-04")).toBe(hours);
  });
});

describe("isOverContract", () => {
  it.each([
    ["under", 120, 160, false],
    ["exactly at", 160, 160, false],
    ["over", 168, 160, true],
    ["no contract", 400, null, false],
  ])("%s", (_, hours, contracted, expected) => {
    expect(isOverContract(hours, contracted)).toBe(expected);
  });
});

describe("summarize", () => {
  it.each([
    ["empty month", [], { totalHours: 0, byCategory: [] }],
    [
      "category order, no zeros",
      [
        booking("remote", "2026-04-01", "2026-04-01"),
        booking("vacation", "2026-04-02", "2026-04-03"),
        booking("full-day", "2026-03-31", "2026-04-02"),
      ],
      {
        totalHours: 24,
        byCategory: [
          { category: "full-day", hours: 16 },
          { category: "remote", hours: 8 },
        ],
      },
    ],
  ])("%s", (_, bookings, expected) => {
    expect(summarize(bookings as Booking[], "2026-04")).toEqual(expected);
  });
});
