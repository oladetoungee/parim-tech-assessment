import { describe, expect, it } from "vitest";
import { londonToUtc, resolveShiftTimes, type ShiftTimesInput } from "./time";

const base: ShiftTimesInput = {
  startDate: "2026-12-22",
  startTime: "09:00",
  sameDay: true,
  endDate: "",
  endTime: "13:00",
  hasBreak: false,
  breakStart: "",
  breakEnd: "",
};

function resolve(patch: Partial<ShiftTimesInput>) {
  return resolveShiftTimes({ ...base, ...patch });
}

function issuePaths(patch: Partial<ShiftTimesInput>) {
  const result = resolve(patch);
  return result.ok ? [] : result.issues.map((i) => i.path);
}

function paid(patch: Partial<ShiftTimesInput>) {
  const result = resolve(patch);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.paidMinutes;
}

describe("londonToUtc", () => {
  it("reads winter times as UTC and summer times as UTC+1", () => {
    expect(londonToUtc("2026-12-22", "09:00")?.toISOString()).toBe("2026-12-22T09:00:00.000Z");
    expect(londonToUtc("2026-07-01", "09:00")?.toISOString()).toBe("2026-07-01T08:00:00.000Z");
  });

  it("rejects a time that doesn't exist on the March change day", () => {
    expect(londonToUtc("2026-03-29", "01:30")).toBeNull();
  });

  it("picks the first of an hour that happens twice in October", () => {
    expect(londonToUtc("2026-10-25", "01:30")?.toISOString()).toBe("2026-10-25T00:30:00.000Z");
  });
});

describe("resolveShiftTimes", () => {
  it("returns UTC times and paid minutes", () => {
    const result = resolve({});
    expect(result).toMatchObject({ ok: true, paidMinutes: 240 });
    if (result.ok) expect(result.times.startsAt.toISOString()).toBe("2026-12-22T09:00:00.000Z");
  });

  it("counts real hours across the clock changes", () => {
    const overnight = { startTime: "22:00", sameDay: false, endTime: "06:00" };
    expect(paid({ ...overnight, startDate: "2026-03-28", endDate: "2026-03-29" })).toBe(7 * 60);
    expect(paid({ ...overnight, startDate: "2026-10-24", endDate: "2026-10-25" })).toBe(9 * 60);
  });

  it("handles a Sunday night shift that ends on Monday", () => {
    expect(paid({ startDate: "2026-12-27", startTime: "22:00", sameDay: false, endDate: "2026-12-28", endTime: "06:00" })).toBe(480);
  });

  it("rejects a start time that doesn't exist", () => {
    expect(issuePaths({ startDate: "2026-03-29", startTime: "01:30", endTime: "09:00" })).toEqual(["startTime"]);
  });

  it("needs the end after the start", () => {
    expect(issuePaths({ endTime: "09:00" })).toEqual(["endTime"]);
    expect(issuePaths({ endTime: "08:00" })).toEqual(["endTime"]);
    expect(issuePaths({ sameDay: false, endDate: "2026-12-21", endTime: "10:00" })).toEqual(["endDate"]);
  });

  it("allows exactly 16 hours and no more", () => {
    expect(paid({ startTime: "06:00", endTime: "22:00" })).toBe(16 * 60);
    expect(issuePaths({ startTime: "06:00", endTime: "22:01" })).toEqual(["endTime"]);
  });

  it("subtracts the break", () => {
    expect(paid({ hasBreak: true, breakStart: "11:00", breakEnd: "11:30" })).toBe(210);
  });

  it("allows a break that crosses midnight", () => {
    const night = { startTime: "20:00", sameDay: false, endDate: "2026-12-23", endTime: "04:00", hasBreak: true };
    expect(paid({ ...night, breakStart: "23:30", breakEnd: "00:30" })).toBe(7 * 60);
    expect(paid({ ...night, breakStart: "01:00", breakEnd: "01:30" })).toBe(450);
  });

  it("keeps the break inside the shift", () => {
    expect(issuePaths({ hasBreak: true, breakStart: "14:00", breakEnd: "14:30" })).toEqual(["breakStart"]);
    expect(issuePaths({ hasBreak: true, breakStart: "12:30", breakEnd: "13:30" })).toEqual(["breakEnd"]);
    expect(issuePaths({ hasBreak: true, breakStart: "11:00", breakEnd: "11:00" })).toEqual(["breakEnd"]);
  });
});
