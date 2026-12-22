import "server-only";
import { and, asc, count, desc, eq, gte, lt, sql, sum } from "drizzle-orm";
import { addMonths, type IsoMonth } from "@/lib/dates";
import type { Dashboard, Expense, ExpensePage, Member } from "@/lib/schemas/expense";
import { db } from "@/server/db";
import { expenses, members } from "@/server/db/schema";
import { buildDashboard, TREND_MONTHS } from "@/server/expenses/dashboard";
import { monthRange, servePage } from "@/server/expenses/rules";

// Reads shared by the route handlers. Newest first, with a stable order for rows on the same day.
const newestFirst = [desc(expenses.date), desc(expenses.createdAt), desc(expenses.id)];

export function listMembers(): Promise<Member[]> {
  return db.select().from(members).orderBy(asc(members.name));
}

export async function getExpense(id: string): Promise<Expense | undefined> {
  const [row] = await db.select().from(expenses).where(eq(expenses.id, id));
  return row;
}

export async function listExpensePage(requestedPage: number, pageSize: number): Promise<ExpensePage> {
  const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(expenses);
  const { page, offset } = servePage(requestedPage, total, pageSize);
  const items = await db.select().from(expenses).orderBy(...newestFirst).limit(pageSize).offset(offset);
  return { items, total, page, pageSize };
}

/** Every expense in a month (the calendar and the CSV export), or everything when month is null. */
export function listExpenses(month: IsoMonth | null): Promise<Expense[]> {
  const query = db.select().from(expenses);
  if (month === null) return query.orderBy(...newestFirst);
  const { from, to } = monthRange(month);
  return query.where(and(gte(expenses.date, from), lt(expenses.date, to))).orderBy(...newestFirst);
}

export async function getDashboard(month: IsoMonth): Promise<Dashboard> {
  const current = monthRange(month);
  const window = monthRange(addMonths(month, -(TREND_MONTHS - 1)), TREND_MONTHS);
  const monthExpr = sql<string>`substr(${expenses.date}, 1, 7)`;

  const [memberRows, cells, totals] = await db.batch([
    db.select().from(members).orderBy(asc(members.name)),
    db
      .select({
        category: expenses.category,
        memberId: expenses.memberId,
        totalCents: sum(expenses.amountCents).mapWith(Number),
        count: count(),
      })
      .from(expenses)
      .where(and(gte(expenses.date, current.from), lt(expenses.date, current.to)))
      .groupBy(expenses.category, expenses.memberId),
    db
      .select({ month: monthExpr, totalCents: sum(expenses.amountCents).mapWith(Number) })
      .from(expenses)
      .where(and(gte(expenses.date, window.from), lt(expenses.date, window.to)))
      .groupBy(monthExpr),
  ]);

  return buildDashboard(month, memberRows, cells, totals);
}
