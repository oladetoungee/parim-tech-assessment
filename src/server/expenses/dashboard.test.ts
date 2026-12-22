import { describe, expect, it } from "vitest";
import { buildDashboard, type MonthCell, type MonthTotal } from "./dashboard";

const members = [
  { id: "alex", name: "Alex" },
  { id: "sam", name: "Sam" },
];

const cells: MonthCell[] = [
  { category: "groceries", memberId: "alex", totalCents: 3000, count: 2 },
  { category: "groceries", memberId: "sam", totalCents: 1000, count: 1 },
  { category: "housing", memberId: "alex", totalCents: 125000, count: 1 },
  { category: "dining", memberId: "sam", totalCents: 4000, count: 3 },
];

describe("buildDashboard", () => {
  it.each<[string, string, MonthCell[], MonthTotal[], (d: ReturnType<typeof buildDashboard>) => unknown, unknown]>([
    ["sums the month", "2026-12", cells, [], (d) => [d.totalCents, d.count], [133000, 7]],
    [
      "orders categories biggest first, ties by name",
      "2026-12",
      [...cells, { category: "dining", memberId: "alex", totalCents: 0, count: 0 }, { category: "transport", memberId: "sam", totalCents: 4000, count: 1 }],
      [],
      (d) => d.byCategory.map((c) => c.category),
      ["housing", "dining", "groceries", "transport"],
    ],
    ["adds up each member", "2026-12", cells, [], (d) => d.byMember, [
      { memberId: "alex", totalCents: 128000, count: 3 },
      { memberId: "sam", totalCents: 5000, count: 4 },
    ]],
    ["keeps a member who paid nothing", "2026-12", [cells[2]!], [], (d) => d.byMember.map((m) => m.totalCents), [125000, 0]],
    ["empty month", "2026-12", [], [], (d) => [d.totalCents, d.count, d.byCategory.length], [0, 0, 0]],
    [
      "previous month across the year boundary",
      "2027-01",
      [],
      [{ month: "2026-12", totalCents: 9900 }],
      (d) => d.previousTotalCents,
      9900,
    ],
    [
      "trend is six months ending at the month, zeros filled in",
      "2027-02",
      [],
      [
        { month: "2026-09", totalCents: 100 },
        { month: "2027-01", totalCents: 300 },
        { month: "2027-02", totalCents: 500 },
      ],
      (d) => d.trend,
      [
        { month: "2026-09", totalCents: 100 },
        { month: "2026-10", totalCents: 0 },
        { month: "2026-11", totalCents: 0 },
        { month: "2026-12", totalCents: 0 },
        { month: "2027-01", totalCents: 300 },
        { month: "2027-02", totalCents: 500 },
      ],
    ],
  ])("%s", (_name, month, monthCells, totals, pick, expected) => {
    expect(pick(buildDashboard(month, members, monthCells, totals))).toEqual(expected);
  });
});
