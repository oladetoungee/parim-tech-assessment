import { describe, expect, it } from "vitest";
import { shiftInputSchema } from "@/lib/schemas/shift";
import { newShiftInput, shiftToInput } from "./shift-drawer";

describe("drawer values", () => {
  it("starts a new shift today when today is on screen, else on Monday", () => {
    expect(newShiftInput("2026-12-21", "2026-12-23").startDate).toBe("2026-12-23");
    expect(newShiftInput("2026-12-28", "2026-12-23").startDate).toBe("2026-12-28");
  });

  it("turns a saved overnight shift with a break back into form values", () => {
    const values = shiftToInput({
      id: "s",
      siteId: "site-1",
      startsAt: "2026-07-01T21:00:00.000Z",
      endsAt: "2026-07-02T05:00:00.000Z",
      breakStart: "2026-07-01T23:00:00.000Z",
      breakEnd: "2026-07-01T23:30:00.000Z",
      isOpen: false,
      notes: "",
      version: 1,
      updatedAt: "2026-07-01T00:00:00.000Z",
      assignees: [{ employeeId: "emp-1", name: "K", role: "Chef", avatarUrl: null, status: "pending", rateCents: 1 }],
      paidMinutes: 450,
      costCents: 0,
    });
    expect(values).toMatchObject({
      startDate: "2026-07-01",
      startTime: "22:00",
      endDate: "2026-07-02",
      endTime: "06:00",
      hasBreak: true,
      breakStart: "00:00",
      breakEnd: "00:30",
    });
    expect(shiftInputSchema.safeParse(values).success).toBe(true);
  });
});
