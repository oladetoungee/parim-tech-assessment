import { addMonths, type IsoMonth } from "@/lib/dates";
import type { CategoryId, Dashboard, Member } from "@/lib/schemas/expense";

export const TREND_MONTHS = 6;

/** One `GROUP BY category, member_id` row for the selected month. */
export type MonthCell = { category: CategoryId; memberId: string; totalCents: number; count: number };
/** One `GROUP BY month` row over the trend window. Months with no spending are simply missing. */
export type MonthTotal = { month: IsoMonth; totalCents: number };

/**
 * Turns two small aggregate queries into the dashboard payload: categories biggest first,
 * every member present (also at €0), and a trend with a zero for each empty month.
 */
export function buildDashboard(month: IsoMonth, members: Member[], cells: MonthCell[], totals: MonthTotal[]): Dashboard {
  const byCategory = new Map<CategoryId, { totalCents: number; count: number }>();
  const byMember = new Map<string, { totalCents: number; count: number }>();
  for (const cell of cells) {
    add(byCategory, cell.category, cell);
    add(byMember, cell.memberId, cell);
  }

  const totalOf = (m: IsoMonth) => totals.find((t) => t.month === m)?.totalCents ?? 0;
  const categories = [...byCategory.entries()]
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => b.totalCents - a.totalCents || a.category.localeCompare(b.category));

  return {
    month,
    totalCents: categories.reduce((sum, c) => sum + c.totalCents, 0),
    count: categories.reduce((sum, c) => sum + c.count, 0),
    previousTotalCents: totalOf(addMonths(month, -1)),
    byCategory: categories,
    byMember: members.map((m) => ({ memberId: m.id, ...(byMember.get(m.id) ?? { totalCents: 0, count: 0 }) })),
    trend: Array.from({ length: TREND_MONTHS }, (_, i) => {
      const m = addMonths(month, i - (TREND_MONTHS - 1));
      return { month: m, totalCents: totalOf(m) };
    }),
  };
}

function add<K>(map: Map<K, { totalCents: number; count: number }>, key: K, cell: MonthCell) {
  const row = map.get(key) ?? { totalCents: 0, count: 0 };
  row.totalCents += cell.totalCents;
  row.count += cell.count;
  map.set(key, row);
}
