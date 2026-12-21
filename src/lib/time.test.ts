import { describe, expect, it } from "vitest";
import {
  addDays,
  daysLeftInMonth,
  formatHours,
  formatWeekRange,
  fromLondon,
  isoWeek,
  londonDate,
  londonTime,
  minutesBetween,
  mondayOf,
  weekDates,
} from "./time";

describe("fromLondon", () => {
  it("reads winter times as UTC", () => {
    expect(fromLondon("2026-12-21", "09:00")?.toISOString()).toBe("2026-12-21T09:00:00.000Z");
  });

  it("reads summer times as UTC+1", () => {
    expect(fromLondon("2026-07-01", "09:00")?.toISOString()).toBe("2026-07-01T08:00:00.000Z");
  });

  it("rejects a time the clocks skip in March", () => {
    expect(fromLondon("2026-03-29", "01:30")).toBeNull();
    expect(fromLondon("2026-03-29", "00:59")).not.toBeNull();
    expect(fromLondon("2026-03-29", "02:00")?.toISOString()).toBe("2026-03-29T01:00:00.000Z");
  });

  it("uses the first of the two 01:30s in October", () => {
    expect(fromLondon("2026-10-25", "01:30")?.toISOString()).toBe("2026-10-25T00:30:00.000Z");
  });

  it("rejects malformed input", () => {
    expect(fromLondon("2026-02-30", "09:00")).toBeNull();
    expect(fromLondon("2026-12-21", "24:00")).toBeNull();
    expect(fromLondon("", "")).toBeNull();
  });
});

describe("London dates", () => {
  it("puts a UTC instant on the London calendar", () => {
    expect(londonDate("2026-06-30T23:30:00Z")).toBe("2026-07-01");
    expect(londonTime("2026-06-30T23:30:00Z")).toBe("00:30");
    expect(londonDate("2026-12-31T23:30:00Z")).toBe("2026-12-31");
  });
});

describe("weeks", () => {
  it("runs Monday to Sunday", () => {
    expect(mondayOf("2026-12-21")).toBe("2026-12-21");
    expect(mondayOf("2026-12-27")).toBe("2026-12-21");
    expect(mondayOf("2026-12-28")).toBe("2026-12-28");
    expect(weekDates("2026-12-28")).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
  });

  it("numbers weeks the ISO way", () => {
    expect(isoWeek("2026-12-21")).toBe(52);
    expect(isoWeek("2026-12-28")).toBe(53);
    expect(isoWeek("2027-01-04")).toBe(1);
    expect(isoWeek("2025-12-29")).toBe(1);
  });

  it("adds days across months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("labels a week's range", () => {
    expect(formatWeekRange("2026-12-21")).toBe("21 – 27 Dec 2026");
    expect(formatWeekRange("2026-11-30")).toBe("30 Nov – 6 Dec 2026");
    expect(formatWeekRange("2026-12-28")).toBe("28 Dec 2026 – 3 Jan 2027");
  });
});

describe("durations", () => {
  it("counts real hours across the clock changes", () => {
    const march = minutesBetween(fromLondon("2026-03-28", "22:00")!, fromLondon("2026-03-29", "06:00")!);
    const october = minutesBetween(fromLondon("2026-10-24", "22:00")!, fromLondon("2026-10-25", "06:00")!);
    expect(march).toBe(7 * 60);
    expect(october).toBe(9 * 60);
  });

  it("formats hours", () => {
    expect(formatHours(240)).toBe("4h");
    expect(formatHours(210)).toBe("3.5h");
    expect(formatHours(750)).toBe("12.5h");
    expect(formatHours(0)).toBe("0h");
  });
});

describe("daysLeftInMonth", () => {
  it("counts today", () => {
    expect(daysLeftInMonth("2026-12-13", "2026-12")).toBe(19);
    expect(daysLeftInMonth("2026-12-31", "2026-12")).toBe(1);
  });

  it("is the whole month ahead and zero behind", () => {
    expect(daysLeftInMonth("2026-12-21", "2027-02")).toBe(28);
    expect(daysLeftInMonth("2026-12-21", "2026-11")).toBe(0);
  });
});
