import { describe, expect, it } from "vitest";
import { emptyShiftForm, shiftFormSchema, type ShiftFormValues } from "./shift-form";

const filled: ShiftFormValues = {
  ...emptyShiftForm,
  siteId: "site-1",
  startDate: "2026-12-22",
  startTime: "09:00",
  endTime: "13:00",
  assigneeIds: ["emp-1"],
};

function errors(values: ShiftFormValues) {
  const result = shiftFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((i) => i.path.join("."));
}

describe("shiftFormSchema", () => {
  it("accepts a filled-in form", () => {
    expect(errors(filled)).toEqual([]);
  });

  it("needs a site, a start and an end", () => {
    expect(errors(emptyShiftForm)).toEqual(
      expect.arrayContaining(["siteId", "startDate", "startTime", "endTime", "assigneeIds"]),
    );
  });

  it("needs an end date only when the shift ends on another day", () => {
    expect(errors({ ...filled, sameDay: false })).toEqual(["endDate"]);
    expect(errors({ ...filled, sameDay: false, endDate: "2026-12-23" })).toEqual([]);
  });

  it("needs both break times once Break is ticked", () => {
    expect(errors({ ...filled, hasBreak: true })).toEqual(["breakStart", "breakEnd"]);
  });

  it("lets an open shift have nobody assigned", () => {
    expect(errors({ ...filled, isOpen: true, assigneeIds: [] })).toEqual([]);
  });

  it("allows 120 characters of notes, counting an emoji as one", () => {
    expect(errors({ ...filled, notes: "👍".repeat(120) })).toEqual([]);
    expect(errors({ ...filled, notes: "a".repeat(121) })).toEqual(["notes"]);
  });
});
