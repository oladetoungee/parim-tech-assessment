import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isApiError } from "@/lib/api-error";
import {
  employeeSearchSchema,
  monthBudgetSchema,
  shiftSchema,
  sitesSchema,
  weekSchema,
} from "@/lib/schemas/api";
import { emptyShiftForm, type ShiftFormValues } from "@/lib/schemas/shift-form";
import { shiftsApi } from "./api";
import { mockServer } from "./mocks/server";

const MONDAY = "2026-12-21";

const form: ShiftFormValues = {
  ...emptyShiftForm,
  siteId: "site-soho",
  startDate: "2026-12-23",
  startTime: "09:00",
  endTime: "13:00",
  assigneeIds: ["emp-john", "emp-katherine"],
};

describe("mock server answers match the API schemas", () => {
  it("for every read endpoint", () => {
    const week = weekSchema.parse(mockServer.week(MONDAY));
    expect(week.days.map((d) => d.date)).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ]);
    expect(week.shifts.length).toBeGreaterThan(0);
    expect(() => shiftSchema.parse(mockServer.shift(week.shifts[0].id))).not.toThrow();
    expect(() => sitesSchema.parse(mockServer.sites())).not.toThrow();
    expect(() => employeeSearchSchema.parse(mockServer.searchEmployees({ q: "a" }))).not.toThrow();
    expect(monthBudgetSchema.parse(mockServer.monthBudget("2026-12-21"))).toMatchObject({
      month: "2026-12",
      daysLeft: 10,
    });
  });

  it("can return an empty week", () => {
    const week = mockServer.week(MONDAY, { empty: true });
    expect(week.shifts).toEqual([]);
    expect(week.totalCostCents).toBe(0);
  });

  it("includes the open shift and the overnight shift from the design", () => {
    const { shifts } = mockServer.week(MONDAY);
    expect(shifts.some((s) => s.isOpen && s.assignees.length === 0)).toBe(true);
    expect(shifts.some((s) => s.startsAt.slice(0, 10) !== s.endsAt.slice(0, 10))).toBe(true);
  });

  it("flags the conflicted employee in search only when a time is given", () => {
    expect(mockServer.searchEmployees({ q: "kath" })[0].conflict).toBe(false);
    expect(mockServer.searchEmployees({ q: "kath", start: "2026-12-23T09:00:00Z" })[0].conflict).toBe(true);
  });

  it("returns the same shift when a create is repeated with one Idempotency-Key", () => {
    const first = mockServer.create(form, "key-1");
    const again = mockServer.create(form, "key-1");
    expect(again.shift.id).toBe(first.shift.id);
  });
});

describe("shiftsApi mock states", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  async function settle<T>(promise: Promise<T>) {
    const result = promise.then(
      (value) => ({ ok: true as const, value }),
      (error: unknown) => ({ ok: false as const, error }),
    );
    await vi.runAllTimersAsync();
    return result;
  }

  it("fails the first load in the error state, then Retry works", async () => {
    const first = await settle(shiftsApi.getWeek("2027-01-04", "error"));
    expect(first.ok).toBe(false);
    if (!first.ok) expect(isApiError(first.error, "INTERNAL")).toBe(true);

    const retry = await settle(shiftsApi.getWeek("2027-01-04", "error"));
    expect(retry.ok).toBe(true);
  });

  it("refuses a save with a schedule conflict naming the people", async () => {
    const result = await settle(shiftsApi.createShift(form, "key-2", "conflict"));
    expect(result.ok).toBe(false);
    if (!result.ok && isApiError(result.error, "SCHEDULE_CONFLICT")) {
      expect(result.error.status).toBe(409);
      expect(result.error.body.error.employeeIds).toEqual(["emp-katherine"]);
    } else {
      throw new Error("expected a SCHEDULE_CONFLICT error");
    }
  });

  it("refuses a re-publish over someone else's edit", async () => {
    const id = mockServer.week(MONDAY).shifts[0].id;
    const result = await settle(shiftsApi.updateShift(id, form, "stale"));
    expect(!result.ok && isApiError(result.error, "STALE_VERSION")).toBe(true);
  });

  it("saves and bumps the version", async () => {
    const before = mockServer.week(MONDAY).shifts[0];
    const result = await settle(shiftsApi.updateShift(before.id, { ...form, version: before.version }, "default"));
    expect(result.ok && result.value.shift.version).toBe(before.version + 1);
  });
});
