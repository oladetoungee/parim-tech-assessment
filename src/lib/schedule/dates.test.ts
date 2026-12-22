import { describe, expect, it } from "vitest";
import { daysInMonth, monthDays, shiftMonth } from "./dates";

describe("dates", () => {
  it("knows February in leap and common years", () => {
    expect(daysInMonth("2024-02")).toBe(29);
    expect(daysInMonth("2023-02")).toBe(28);
    expect(daysInMonth("2000-02")).toBe(29);
    expect(daysInMonth("2100-02")).toBe(28);
  });

  it("lists the days with weekdays and weekends", () => {
    const days = monthDays("2023-04");
    expect(days).toHaveLength(30);
    expect(days[0]).toEqual({ date: "2023-04-01", day: 1, weekday: "Sat", weekend: true });
    expect(days[3]).toMatchObject({ weekday: "Tue", weekend: false });
  });

  it("moves across year edges", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});
