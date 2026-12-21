import { describe, expect, it } from "vitest";
import type { Shift } from "@/lib/schemas/api";
import { shiftFormSchema } from "@/lib/schemas/shift-form";
import { newShiftValues, toFormValues } from "./form-values";

const overnight: Shift = {
  id: "s1",
  siteId: "site-soho",
  startsAt: "2026-12-26T22:00:00Z",
  endsAt: "2026-12-27T09:30:00Z",
  breakStart: "2026-12-27T02:00:00Z",
  breakEnd: "2026-12-27T02:30:00Z",
  isOpen: false,
  notes: "Contact Kat",
  version: 3,
  updatedAt: "2026-12-20T10:00:00Z",
  durationMinutes: 660,
  costCents: 55_000,
  assignees: [
    {
      employeeId: "emp-john",
      name: "John Smith",
      role: "Waiter",
      avatarUrl: null,
      status: "confirmed",
      rateCents: 5_000,
    },
  ],
};

describe("toFormValues", () => {
  it("fills the form from an overnight shift with a break", () => {
    expect(toFormValues(overnight)).toEqual({
      siteId: "site-soho",
      startDate: "2026-12-26",
      startTime: "22:00",
      sameDay: false,
      endDate: "2026-12-27",
      endTime: "09:30",
      hasBreak: true,
      breakStart: "02:00",
      breakEnd: "02:30",
      isOpen: false,
      assigneeIds: ["emp-john"],
      notes: "Contact Kat",
      version: 3,
    });
  });

  it("reads summer shifts in British Summer Time", () => {
    const summer = { ...overnight, startsAt: "2026-07-01T08:00:00Z", endsAt: "2026-07-01T12:00:00Z" };
    expect(toFormValues(summer)).toMatchObject({ startTime: "09:00", endTime: "13:00", sameDay: true });
  });

  it("gives values the form schema accepts", () => {
    expect(shiftFormSchema.safeParse(toFormValues(overnight)).success).toBe(true);
  });
});

describe("newShiftValues", () => {
  it("starts on the given day with everything else empty", () => {
    expect(newShiftValues("2026-12-22")).toMatchObject({ startDate: "2026-12-22", startTime: "", sameDay: true });
  });
});
