import { describe, expect, it } from "vitest";
import { ApiError, saveShiftResponseSchema, shiftResponseSchema, weekResponseSchema } from "@/lib/schemas/api";
import type { ShiftInput } from "@/lib/schemas/shift";
import { addDays, londonDate, mondayOf } from "@/lib/time";
import { createMockApi } from "./mock-client";

const now = new Date("2026-12-22T10:00:00Z");
const monday = mondayOf(londonDate(now)); // 2026-12-21
const make = () => createMockApi({ now: () => now, latency: 0 });

const input = (over: Partial<ShiftInput> = {}): ShiftInput => ({
  siteId: "site-1",
  startDate: addDays(monday, 4),
  startTime: "13:00",
  endDate: addDays(monday, 4),
  endTime: "17:00",
  hasBreak: false,
  breakStart: "",
  breakEnd: "",
  isOpen: false,
  assigneeIds: ["emp-9"],
  notes: "",
  ...over,
});

const apiError = async (p: Promise<unknown>) => {
  const e = await p.then(
    () => null,
    (err: unknown) => err,
  );
  expect(e).toBeInstanceOf(ApiError);
  return e as ApiError;
};

describe("mock API", () => {
  it("returns weeks shaped like the API", async () => {
    const { client } = make();
    const week = await client.getWeek(monday);
    expect(weekResponseSchema.parse(week).shifts.length).toBeGreaterThan(0);
    expect(week.totalCostCents).toBe(week.days.reduce((s, d) => s + d.costCents, 0));
  });

  it("creates a shift once per idempotency key", async () => {
    const { client } = make();
    const a = await client.createShift(input(), "key-1");
    const b = await client.createShift(input(), "key-1");
    expect(saveShiftResponseSchema.parse(a)).toEqual(b);
    const week = await client.getWeek(monday);
    expect(week.shifts.filter((s) => s.id === a.shift.id)).toHaveLength(1);
  });

  it("rejects someone booked on an overlapping shift with 409", async () => {
    const { client } = make();
    // emp-1 works Tuesday 08:00-11:30 in the seed.
    const e = await apiError(
      client.createShift(input({ startDate: addDays(monday, 1), endDate: addDays(monday, 1), startTime: "10:00", endTime: "12:00", assigneeIds: ["emp-1"] }), "k"),
    );
    expect(e.status).toBe(409);
    expect(e.code).toBe("SCHEDULE_CONFLICT");
    expect(e.body.conflicts).toEqual([{ employeeId: "emp-1", name: "Katherine Doe" }]);
  });

  it("allows back-to-back shifts", async () => {
    const { client } = make();
    const r = await client.createShift(
      input({ startDate: addDays(monday, 1), endDate: addDays(monday, 1), startTime: "11:30", endTime: "12:00", assigneeIds: ["emp-1"] }),
      "k",
    );
    expect(r.shift.assignees[0].status).toBe("pending");
  });

  it("flags conflicts in search but still lists the person", async () => {
    const { client } = make();
    const start = `${addDays(monday, 1)}T09:00:00.000Z`;
    const end = `${addDays(monday, 1)}T10:00:00.000Z`;
    const { employees } = await client.searchEmployees({ q: "kath", start, end });
    expect(employees).toEqual([expect.objectContaining({ id: "emp-1", conflict: true })]);
  });

  it("never conflicts a shift with itself when editing", async () => {
    const { client } = make();
    const { shifts } = await client.getWeek(monday);
    const tuesday = shifts.find((s) => londonDate(s.startsAt) === addDays(monday, 1))!;
    const { employees } = await client.searchEmployees({
      q: "",
      start: tuesday.startsAt,
      end: tuesday.endsAt,
      excludeShiftId: tuesday.id,
    });
    expect(employees.find((e) => e.id === "emp-1")?.conflict).toBe(false);
  });

  it("refuses a stale version and bumps the version on save", async () => {
    const { client } = make();
    const created = await client.createShift(input(), "k");
    const updated = await client.updateShift(created.shift.id, { ...input({ endTime: "18:00" }), version: 1 });
    expect(updated.shift.version).toBe(2);
    const e = await apiError(client.updateShift(created.shift.id, { ...input(), version: 1 }));
    expect(e.code).toBe("STALE_VERSION");
  });

  it("keeps a person's rate from when they were assigned", async () => {
    const { client } = make();
    const created = await client.createShift(input({ assigneeIds: ["emp-9"] }), "k");
    expect(created.shift.assignees[0].rateCents).toBe(4000);
    expect(created.shift.costCents).toBe(16000);
  });

  it("answers bad input with VALIDATION and a message per field", async () => {
    const { client } = make();
    const e = await apiError(client.createShift(input({ siteId: "", endTime: "12:00" }), "k"));
    expect(e.status).toBe(400);
    expect(e.body.fields).toEqual({ siteId: "Pick a site", endTime: "End must be after the start" });
  });

  it("answers an unknown shift with NOT_FOUND", async () => {
    const { client } = make();
    expect((await apiError(client.getShift("nope"))).status).toBe(404);
  });

  it("saves over budget, and says so", async () => {
    const { client } = make();
    const r = await client.createShift(input(), "k");
    expect(shiftResponseSchema.parse({ shift: r.shift })).toBeTruthy();
    expect(r.overBudget).toBe(true); // the $820 month is always over
  });

  it("forces UI states through the scenario", async () => {
    const api = make();
    api.setScenario("empty");
    expect((await api.client.getWeek(monday)).shifts).toEqual([]);
    api.setScenario("error");
    expect((await apiError(api.client.getWeek(monday))).code).toBe("INTERNAL");
    api.setScenario("save-conflict");
    expect((await apiError(api.client.createShift(input(), "k2"))).code).toBe("SCHEDULE_CONFLICT");
  });
});
