import { describe, expect, it } from "vitest";
import type { Shift } from "@/lib/schemas/api";
import { layoutDay, shiftTone } from "./week-layout";

function shift(id: string, startsAt: string, endsAt: string, extra: Partial<Shift> = {}): Shift {
  return {
    id,
    siteId: "site-soho",
    startsAt,
    endsAt,
    breakStart: null,
    breakEnd: null,
    isOpen: false,
    notes: "",
    version: 1,
    updatedAt: startsAt,
    durationMinutes: 0,
    costCents: 0,
    assignees: [],
    ...extra,
  };
}

const DAY = "2026-12-22";

describe("layoutDay", () => {
  it("places a shift by its London start time", () => {
    const [card] = layoutDay([shift("a", "2026-12-22T09:00:00Z", "2026-12-22T13:00:00Z")], DAY);
    expect(card).toMatchObject({ top: 540, height: 240, lane: 0, lanes: 1, continues: false });
  });

  it("keeps a shift in the column of the day it starts", () => {
    const shifts = [shift("night", "2026-12-21T22:00:00Z", "2026-12-22T06:00:00Z")];
    expect(layoutDay(shifts, "2026-12-22")).toEqual([]);
    expect(layoutDay(shifts, "2026-12-21")[0]).toMatchObject({ top: 1320, height: 120, continues: true });
  });

  it("uses summer time in summer", () => {
    const [card] = layoutDay([shift("a", "2026-07-01T08:00:00Z", "2026-07-01T12:00:00Z")], "2026-07-01");
    expect(card.top).toBe(9 * 60);
  });

  it("puts overlapping shifts side by side", () => {
    const cards = layoutDay(
      [
        shift("a", "2026-12-22T08:00:00Z", "2026-12-22T12:00:00Z"),
        shift("b", "2026-12-22T10:00:00Z", "2026-12-22T14:00:00Z"),
        shift("c", "2026-12-22T12:30:00Z", "2026-12-22T15:00:00Z"),
        shift("d", "2026-12-22T18:00:00Z", "2026-12-22T20:00:00Z"),
      ],
      DAY,
    );
    const byId = Object.fromEntries(cards.map((c) => [c.shift.id, c]));
    expect(byId.a).toMatchObject({ lane: 0, lanes: 2 });
    expect(byId.b).toMatchObject({ lane: 1, lanes: 2 });
    expect(byId.c).toMatchObject({ lane: 0, lanes: 2 });
    expect(byId.d).toMatchObject({ lane: 0, lanes: 1 });
  });

  it("lets back-to-back shifts share a lane", () => {
    const cards = layoutDay(
      [
        shift("a", "2026-12-22T08:00:00Z", "2026-12-22T12:00:00Z"),
        shift("b", "2026-12-22T12:00:00Z", "2026-12-22T14:00:00Z"),
      ],
      DAY,
    );
    expect(cards.map((c) => [c.lane, c.lanes])).toEqual([
      [0, 1],
      [0, 1],
    ]);
  });
});

describe("shiftTone", () => {
  const person = (status: "pending" | "confirmed") => ({
    employeeId: status,
    name: "A B",
    role: "Chef" as const,
    avatarUrl: null,
    status,
    rateCents: 5000,
  });
  const base = shift("a", "2026-12-22T09:00:00Z", "2026-12-22T13:00:00Z");

  it("is open with nobody assigned", () => {
    expect(shiftTone({ ...base, isOpen: true })).toBe("open");
  });

  it("is pending while anyone is pending", () => {
    expect(shiftTone({ ...base, assignees: [person("confirmed"), person("pending")] })).toBe("pending");
  });

  it("is confirmed when everyone has confirmed", () => {
    expect(shiftTone({ ...base, assignees: [person("confirmed")] })).toBe("confirmed");
  });
});
