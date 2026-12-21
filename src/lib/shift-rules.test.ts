import { describe, expect, it } from "vitest";
import { formatMoney, formatMoneyCompact, formatMoneyExact, percentOf } from "./money";
import {
  countCharacters,
  dayBudgetCents,
  estimateMonthCents,
  gridPlacement,
  layoutLanes,
  overlaps,
  paidMinutes,
  resolveShiftTimes,
  shiftCostCents,
  shiftDay,
  shiftStatus,
  summarizeWeek,
  type TimeFields,
} from "./shift-rules";
import { fromLondon } from "./time";

const fields = (over: Partial<TimeFields> = {}): TimeFields => ({
  startDate: "2026-12-21",
  startTime: "09:00",
  endDate: "2026-12-21",
  endTime: "17:00",
  hasBreak: false,
  breakStart: "",
  breakEnd: "",
  ...over,
});

describe("resolveShiftTimes", () => {
  it("turns London times into instants", () => {
    const r = resolveShiftTimes(fields());
    expect(r.ok && r.times.startsAt.toISOString()).toBe("2026-12-21T09:00:00.000Z");
    expect(r.ok && r.times.endsAt.toISOString()).toBe("2026-12-21T17:00:00.000Z");
  });

  it("asks for missing times", () => {
    expect(resolveShiftTimes(fields({ startTime: "" }))).toEqual({
      ok: false,
      errors: { startTime: "Pick a time" },
    });
  });

  it("needs the end after the start", () => {
    const r = resolveShiftTimes(fields({ endTime: "09:00" }));
    expect(r).toEqual({ ok: false, errors: { endTime: "End must be after the start" } });
  });

  it("allows exactly 16 hours and no more", () => {
    expect(resolveShiftTimes(fields({ startTime: "06:00", endTime: "22:00" })).ok).toBe(true);
    expect(resolveShiftTimes(fields({ startTime: "06:00", endTime: "22:01" }))).toEqual({
      ok: false,
      errors: { endTime: "A shift can be at most 16 hours" },
    });
  });

  it("rejects a time the clocks skip", () => {
    const r = resolveShiftTimes(fields({ startDate: "2026-03-29", startTime: "01:30", endDate: "2026-03-29" }));
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors.startTime).toMatch(/doesn't exist/);
  });

  it("allows a break that crosses midnight", () => {
    const r = resolveShiftTimes(
      fields({ startTime: "20:00", endDate: "2026-12-22", endTime: "04:00", hasBreak: true, breakStart: "23:45", breakEnd: "00:15" }),
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.times.breakStart?.toISOString()).toBe("2026-12-21T23:45:00.000Z");
      expect(r.times.breakEnd?.toISOString()).toBe("2026-12-22T00:15:00.000Z");
    }
  });

  it("keeps the break inside the shift", () => {
    expect(resolveShiftTimes(fields({ hasBreak: true, breakStart: "16:30", breakEnd: "17:30" }))).toEqual({
      ok: false,
      errors: { breakEnd: "The break must end before the shift does" },
    });
    expect(resolveShiftTimes(fields({ hasBreak: true, breakStart: "08:00", breakEnd: "08:30" }))).toEqual({
      ok: false,
      errors: { breakStart: "The break must start during the shift" },
    });
  });

  it("needs both break times when there is a break", () => {
    expect(resolveShiftTimes(fields({ hasBreak: true, breakStart: "12:00" }))).toEqual({
      ok: false,
      errors: { breakEnd: "Pick a time" },
    });
  });
});

describe("paid hours and cost", () => {
  it("takes the break off", () => {
    expect(
      paidMinutes({
        startsAt: "2026-12-21T09:00:00Z",
        endsAt: "2026-12-21T13:30:00Z",
        breakStart: "2026-12-21T11:30:00Z",
        breakEnd: "2026-12-21T12:00:00Z",
      }),
    ).toBe(240);
  });

  it("uses real hours on the clock-change nights", () => {
    const shift = (date: string, next: string) => ({
      startsAt: fromLondon(date, "22:00")!,
      endsAt: fromLondon(next, "06:00")!,
      breakStart: null,
      breakEnd: null,
    });
    expect(paidMinutes(shift("2026-03-28", "2026-03-29"))).toBe(420);
    expect(paidMinutes(shift("2026-10-24", "2026-10-25"))).toBe(540);
  });

  it("is each person's rate times paid hours", () => {
    expect(shiftCostCents(240, [5000, 5000, 2500])).toBe(50000);
    expect(shiftCostCents(90, [1999])).toBe(2999);
    expect(shiftCostCents(240, [])).toBe(0);
  });
});

describe("overlaps", () => {
  const s = (a: string, b: string) => ({ startsAt: `2026-12-21T${a}:00Z`, endsAt: `2026-12-21T${b}:00Z` });

  it("catches overlapping shifts", () => {
    expect(overlaps(s("09:00", "13:00"), s("12:00", "18:00"))).toBe(true);
    expect(overlaps(s("09:00", "18:00"), s("12:00", "13:00"))).toBe(true);
  });

  it("allows back to back", () => {
    expect(overlaps(s("09:00", "17:00"), s("17:00", "22:00"))).toBe(false);
  });
});

describe("days and weeks", () => {
  it("puts a Sunday night shift in Sunday's week and day", () => {
    const start = fromLondon("2026-12-27", "22:00")!;
    expect(shiftDay({ startsAt: start })).toBe("2026-12-27");
    const week = summarizeWeek(
      "2026-12-21",
      [{ startsAt: start, paidMinutes: 480, costCents: 40000 }],
      1_650_000,
    );
    expect(week.days[6]).toMatchObject({ date: "2026-12-27", costCents: 40000, paidMinutes: 480 });
    expect(week.totalCostCents).toBe(40000);
  });

  it("marks a day over its share of the weekly budget", () => {
    expect(dayBudgetCents(1_650_000)).toBe(235_714);
    const week = summarizeWeek(
      "2026-12-21",
      [
        { startsAt: "2026-12-22T09:00:00Z", paidMinutes: 600, costCents: 235_714 },
        { startsAt: "2026-12-23T09:00:00Z", paidMinutes: 600, costCents: 235_715 },
      ],
      1_650_000,
    );
    expect(week.days[1].overBudget).toBe(false);
    expect(week.days[2].overBudget).toBe(true);
  });
});

describe("estimateMonthCents", () => {
  it("adds a new shift's cost", () => {
    expect(estimateMonthCents({ month: "2026-12", spentCents: 48000, newCostCents: 80000 })).toBe(128000);
  });

  it("swaps an edited shift's old cost for its new one", () => {
    expect(
      estimateMonthCents({
        month: "2026-12",
        spentCents: 128000,
        newCostCents: 60000,
        previous: { startsAt: "2026-12-10T09:00:00Z", costCents: 80000 },
      }),
    ).toBe(108000);
  });

  it("counts a shift in the month it starts", () => {
    expect(
      estimateMonthCents({
        month: "2027-01",
        spentCents: 10000,
        newCostCents: 5000,
        previous: { startsAt: "2026-12-31T22:00:00Z", costCents: 5000 },
      }),
    ).toBe(15000);
  });
});

describe("shiftStatus", () => {
  it("is open with nobody, confirmed when all confirm, else pending", () => {
    expect(shiftStatus({ isOpen: true, assignees: [] })).toBe("open");
    expect(shiftStatus({ isOpen: false, assignees: [{ status: "confirmed" }] })).toBe("confirmed");
    expect(shiftStatus({ isOpen: false, assignees: [{ status: "confirmed" }, { status: "pending" }] })).toBe("pending");
  });
});

describe("countCharacters", () => {
  it("counts an emoji as one", () => {
    expect(countCharacters("hi 👋🏽")).toBe(4);
    expect(countCharacters("👨‍👩‍👧")).toBe(1);
  });
});

describe("grid placement", () => {
  it("runs an overnight card to the bottom of its start day", () => {
    expect(gridPlacement({ startsAt: "2026-12-22T19:00:00Z", endsAt: "2026-12-23T12:00:00Z" })).toEqual({
      start: 19 * 60,
      end: 24 * 60,
      endsSameDay: false,
    });
  });

  it("puts overlapping cards side by side", () => {
    const lanes = layoutLanes([
      { id: "a", start: 540, end: 780 },
      { id: "b", start: 720, end: 1080 },
      { id: "c", start: 1200, end: 1260 },
    ]);
    expect(lanes.get("a")).toEqual({ lane: 0, lanes: 2 });
    expect(lanes.get("b")).toEqual({ lane: 1, lanes: 2 });
    expect(lanes.get("c")).toEqual({ lane: 0, lanes: 1 });
  });

  it("treats short cards as their minimum height", () => {
    const lanes = layoutLanes(
      [
        { id: "a", start: 540, end: 570 },
        { id: "b", start: 600, end: 660 },
      ],
      120,
    );
    expect(lanes.get("b")).toEqual({ lane: 1, lanes: 2 });
  });
});

describe("money", () => {
  it("formats cents", () => {
    expect(formatMoney(88000)).toBe("$880");
    expect(formatMoney(88050)).toBe("$880.50");
    expect(formatMoneyExact(128000)).toBe("$1,280.00");
    expect(formatMoneyCompact(1_650_000)).toBe("$16.5k");
    expect(formatMoneyCompact(120_000)).toBe("$1.2k");
    expect(formatMoneyCompact(88000)).toBe("$880");
    expect(percentOf(128000, 82000)).toBe(156);
  });
});
