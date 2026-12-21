import { describe, expect, it } from "vitest";
import { estimateMonthSpend, monthOf, shiftCostCents, summarizeWeek, weekRange } from "./budget";

describe("shiftCostCents", () => {
  it("is each rate times the paid hours", () => {
    expect(shiftCostCents([5_000, 6_500], 240)).toBe(46_000);
    expect(shiftCostCents([4_500], 210)).toBe(15_750);
    expect(shiftCostCents([], 240)).toBe(0);
  });
});

describe("summarizeWeek", () => {
  const weekly = 1_650_000; // a day's share is about $2,357.14

  it("puts each shift on the day it starts and flags days over their share", () => {
    const week = summarizeWeek(
      "2026-12-21",
      [
        { startsAt: "2026-12-21T09:00:00Z", durationMinutes: 240, costCents: 100_000 },
        { startsAt: "2026-12-21T18:00:00Z", durationMinutes: 240, costCents: 200_000 },
        // Sunday 22:00 to Monday morning counts toward Sunday.
        { startsAt: "2026-12-27T22:00:00Z", durationMinutes: 480, costCents: 50_000 },
      ],
      weekly,
    );
    expect(week.days[0]).toEqual({ date: "2026-12-21", minutes: 480, costCents: 300_000, overBudget: true });
    expect(week.days[6]).toEqual({ date: "2026-12-27", minutes: 480, costCents: 50_000, overBudget: false });
    expect(week.totalCostCents).toBe(350_000);
    expect(week.overBudget).toBe(false);
  });
});

describe("ranges", () => {
  it("runs a week from Monday midnight to the next Monday midnight in London", () => {
    const { start, end } = weekRange("2026-03-23");
    expect(start.toISOString()).toBe("2026-03-23T00:00:00.000Z");
    expect(end.toISOString()).toBe("2026-03-29T23:00:00.000Z");
  });

  it("gives the month, its range and the days left", () => {
    const month = monthOf("2026-12-22");
    expect(month).toMatchObject({ month: "2026-12", daysLeft: 9 });
    expect(month.start.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(month.end.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(monthOf("2026-07-31").start.toISOString()).toBe("2026-06-30T23:00:00.000Z");
  });
});

describe("estimateMonthSpend", () => {
  it("adds a new shift's cost", () => {
    expect(estimateMonthSpend({ spentCents: 100_000, newCostCents: 28_000 })).toBe(128_000);
  });

  it("swaps an edited shift's old cost for its new one in the same month", () => {
    expect(estimateMonthSpend({ spentCents: 100_000, newCostCents: 30_000, previousCostCents: 20_000, previousInSameMonth: true })).toBe(110_000);
    expect(estimateMonthSpend({ spentCents: 100_000, newCostCents: 30_000, previousCostCents: 20_000 })).toBe(130_000);
  });
});
