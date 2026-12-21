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
    expect(errors({ ...filled, startTime: "22:00", sameDay: false, endDate: "2026-12-23", endTime: "06:00" })).toEqual([]);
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

  it("checks the time rules once the times are filled in", () => {
    expect(errors({ ...filled, endTime: "08:00" })).toEqual(["endTime"]);
    expect(errors({ ...filled, startTime: "06:00", endTime: "22:30" })).toEqual(["endTime"]);
    expect(errors({ ...filled, hasBreak: true, breakStart: "14:00", breakEnd: "14:30" })).toEqual(["breakStart"]);
    expect(errors({ ...filled, startDate: "2026-03-29", startTime: "01:30", endTime: "09:00" })).toEqual(["startTime"]);
  });

  it("rejects the same person twice, and people on an open shift", () => {
    expect(errors({ ...filled, assigneeIds: ["emp-1", "emp-1"] })).toEqual(["assigneeIds"]);
    expect(errors({ ...filled, isOpen: true })).toEqual(["assigneeIds"]);
  });

  it("rejects badly formed dates and times, as the API might receive", () => {
    expect(errors({ ...filled, startDate: "22/12/2026", startTime: "9am" })).toEqual(["startDate", "startTime"]);
  });
});
