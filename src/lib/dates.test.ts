import { describe, expect, it } from "vitest";
import { addMonths, daysInMonth, formatDate, isIsoDate, isIsoMonth, monthGrid, todayLocal } from "./dates";

describe("dates", () => {
  it("steps months across a year boundary", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(addMonths("2026-03", -6)).toBe("2025-09");
  });

  it("knows month lengths and leap years", () => {
    expect(daysInMonth("2026-02")).toBe(28);
    expect(daysInMonth("2028-02")).toBe(29);
    expect(daysInMonth("2026-12")).toBe(31);
  });

  it("rejects impossible dates and months", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoMonth("2026-13")).toBe(false);
    expect(isIsoMonth("2026-12")).toBe(true);
  });

  it("builds a Monday-first grid", () => {
    const weeks = monthGrid("2026-12"); // 1 Dec 2026 is a Tuesday
    expect(weeks[0]![0]).toEqual({ date: "2026-11-30", day: 30, inMonth: false });
    expect(weeks[0]![1]).toEqual({ date: "2026-12-01", day: 1, inMonth: true });
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks.flat().filter((d) => d.inMonth)).toHaveLength(31);
  });

  it("uses the local day for today and never shifts a stored date", () => {
    expect(todayLocal(new Date(2026, 11, 1, 23, 30))).toBe("2026-12-01");
    expect(formatDate("2026-12-01")).toBe("1 Dec 2026");
  });
});
