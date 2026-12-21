import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDayHeader,
  formatHours,
  formatMoney,
  formatMoneyCompact,
  formatMoneyShort,
  formatRelative,
  formatShiftRange,
  formatWeekRange,
  isIsoDate,
  isoWeekNumber,
  londonParts,
  mondayOf,
  todayInLondon,
} from "./format";

describe("money", () => {
  it("shortens to thousands in the grid", () => {
    expect(formatMoneyShort(88_000)).toBe("$880");
    expect(formatMoneyShort(120_000)).toBe("$1.2k");
    expect(formatMoneyShort(1_650_000)).toBe("$16.5k");
    expect(formatMoneyShort(200_000)).toBe("$2k");
  });

  it("shows cents in full", () => {
    expect(formatMoney(128_000)).toBe("$1,280.00");
    expect(formatMoneyCompact(5_000)).toBe("$50");
    expect(formatMoneyCompact(1_250)).toBe("$12.50");
  });
});

describe("formatHours", () => {
  it("shows hours with up to two decimals", () => {
    expect(formatHours(240)).toBe("4h");
    expect(formatHours(210)).toBe("3.5h");
    expect(formatHours(435)).toBe("7.25h");
    expect(formatHours(0)).toBe("0h");
  });
});

describe("londonParts", () => {
  it("reads winter times as GMT", () => {
    expect(londonParts("2026-12-21T09:00:00Z")).toMatchObject({ date: "2026-12-21", time: "09:00", weekday: "Mon" });
  });

  it("reads summer times as BST", () => {
    expect(londonParts("2026-07-01T23:30:00Z")).toMatchObject({ date: "2026-07-02", time: "00:30", minutes: 30 });
  });
});

describe("formatShiftRange", () => {
  it("keeps a same-day shift short", () => {
    expect(formatShiftRange("2026-12-21T09:00:00Z", "2026-12-21T13:00:00Z")).toBe("09:00-13:00");
  });

  it("names both days when a shift crosses midnight", () => {
    expect(formatShiftRange("2026-12-24T19:00:00Z", "2026-12-25T07:30:00Z")).toBe("19:00 (Thu) - 07:30 (Fri)");
  });
});

describe("formatRelative", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  it("rounds to the largest unit", () => {
    expect(formatRelative("2026-12-22T11:59:40Z", now)).toBe("just now");
    expect(formatRelative("2026-12-22T11:15:00Z", now)).toBe("45m ago");
    expect(formatRelative("2026-12-22T07:00:00Z", now)).toBe("5h ago");
    expect(formatRelative("2026-12-19T12:00:00Z", now)).toBe("3d ago");
  });
});

describe("calendar dates", () => {
  it("adds days across months and years", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("finds the Monday of a week", () => {
    expect(mondayOf("2026-12-21")).toBe("2026-12-21");
    expect(mondayOf("2026-12-27")).toBe("2026-12-21");
    expect(mondayOf("2027-01-01")).toBe("2026-12-28");
  });

  it("checks a YYYY-MM-DD string is a real date", () => {
    expect(isIsoDate("2026-12-21")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("21/12/2026")).toBe(false);
    expect(isIsoDate(null)).toBe(false);
  });

  it("gives the ISO week number", () => {
    expect(isoWeekNumber("2026-12-21")).toBe(52);
    expect(isoWeekNumber("2026-12-28")).toBe(53);
    expect(isoWeekNumber("2027-01-04")).toBe(1);
    expect(isoWeekNumber("2024-08-12")).toBe(33);
  });

  it("reads today in London", () => {
    expect(todayInLondon(new Date("2026-12-21T23:30:00Z"))).toBe("2026-12-21");
    expect(todayInLondon(new Date("2026-06-30T23:30:00Z"))).toBe("2026-07-01");
  });

  it("formats day headers and week ranges", () => {
    expect(formatDayHeader("2026-12-22")).toEqual({ weekday: "Tue", day: "22" });
    expect(formatWeekRange("2026-12-21")).toBe("21 Dec - 27 Dec");
  });
});
