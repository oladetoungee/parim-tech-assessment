import { describe, expect, it } from "vitest";
import { shiftInputSchema, shiftUpdateSchema, type ShiftInput } from "./shift";

const valid: ShiftInput = {
  siteId: "site-1",
  startDate: "2026-12-21",
  startTime: "09:00",
  endDate: "2026-12-21",
  endTime: "13:00",
  hasBreak: false,
  breakStart: "",
  breakEnd: "",
  isOpen: false,
  assigneeIds: ["emp-1"],
  notes: "",
};

const issues = (input: unknown) => {
  const r = shiftInputSchema.safeParse(input);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("shiftInputSchema", () => {
  it("accepts a valid shift", () => {
    expect(shiftInputSchema.safeParse(valid).success).toBe(true);
  });

  it("needs a site", () => {
    expect(issues({ ...valid, siteId: "" })).toEqual({ siteId: "Pick a site" });
  });

  it("reports time rules on their fields", () => {
    expect(issues({ ...valid, endTime: "08:00" })).toEqual({ endTime: "End must be after the start" });
  });

  it("allows an open shift only with nobody assigned", () => {
    expect(shiftInputSchema.safeParse({ ...valid, isOpen: true, assigneeIds: [] }).success).toBe(true);
    expect(issues({ ...valid, isOpen: true })).toEqual({ assigneeIds: "An open shift has nobody assigned" });
    expect(issues({ ...valid, assigneeIds: [] })).toEqual({
      assigneeIds: "Add someone, or mark it as an open shift",
    });
  });

  it("refuses the same person twice", () => {
    expect(issues({ ...valid, assigneeIds: ["emp-1", "emp-1"] })).toEqual({
      assigneeIds: "The same person is added twice",
    });
  });

  it("counts emoji as one character in notes", () => {
    expect(shiftInputSchema.safeParse({ ...valid, notes: "🙂".repeat(120) }).success).toBe(true);
    expect(issues({ ...valid, notes: "a".repeat(121) })).toEqual({ notes: "Notes can be up to 120 characters" });
  });
});

describe("shiftUpdateSchema", () => {
  it("needs the version that was opened", () => {
    expect(shiftUpdateSchema.safeParse(valid).success).toBe(false);
    expect(shiftUpdateSchema.safeParse({ ...valid, version: 3 }).success).toBe(true);
  });
});
