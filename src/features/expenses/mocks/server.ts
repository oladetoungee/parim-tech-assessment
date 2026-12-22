/*
 * In-memory stand-in for the step 2 API, with the same request and response shapes.
 * Add ?mock=loading, ?mock=empty or ?mock=error to any URL to see that state.
 */
import { addMonths, monthOf } from "@/lib/dates";
import { clampPage } from "@/lib/pagination";
import type { Dashboard, Expense, ExpenseInput, ExpensePage, Member } from "@/lib/schemas/expense";
import { buildFixtures, MEMBERS } from "./fixtures";

export type MockState = "loading" | "empty" | "error" | null;

export function mockState(): MockState {
  if (typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("mock");
  return value === "loading" || value === "empty" || value === "error" ? value : null;
}

let store: Expense[] | null = null;
const db = () => (store ??= buildFixtures());

const byNewest = (a: Expense, b: Expense) =>
  b.date.localeCompare(a.date) || b.createdAt - a.createdAt || b.id.localeCompare(a.id);

async function respond<T>(value: () => T, empty?: () => T): Promise<T> {
  const state = mockState();
  if (state === "loading") return new Promise<T>(() => {});
  await new Promise((r) => setTimeout(r, 350));
  if (state === "error") throw new Error("We couldn't reach the server.");
  if (state === "empty" && empty) return empty();
  return value();
}

export const mockApi = {
  members: () => respond<Member[]>(() => MEMBERS),

  expensePage: (page: number, pageSize: number) =>
    respond<ExpensePage>(
      () => {
        const all = [...db()].sort(byNewest);
        const p = clampPage(page, all.length, pageSize);
        return { items: all.slice((p - 1) * pageSize, p * pageSize), total: all.length, page: p, pageSize };
      },
      () => ({ items: [], total: 0, page: 1, pageSize }),
    ),

  expenseMonth: (month: string) =>
    respond<Expense[]>(
      () => db().filter((e) => monthOf(e.date) === month).sort(byNewest),
      () => [],
    ),

  dashboard: (month: string) => respond<Dashboard>(() => summarize(db(), month), () => summarize([], month)),

  create: (input: ExpenseInput) =>
    respond<Expense>(() => {
      const existing = db().find((e) => e.id === input.id);
      if (existing) return existing; // a retry with the same client id
      const now = Date.now();
      const expense: Expense = { ...input, version: 1, createdAt: now, updatedAt: now };
      db().push(expense);
      return expense;
    }),

  update: (input: ExpenseInput & { version: number }) =>
    respond<Expense>(() => {
      const index = db().findIndex((e) => e.id === input.id);
      const current = db()[index];
      if (!current) throw new Error("This expense was deleted.");
      const { version, ...rest } = input;
      if (current.version !== version) throw new Error("Someone else changed this expense.");
      const next: Expense = { ...current, ...rest, version: version + 1, updatedAt: Date.now() };
      db()[index] = next;
      return next;
    }),

  remove: (id: string) =>
    respond<void>(() => {
      store = db().filter((e) => e.id !== id);
    }),
};

function summarize(all: Expense[], month: string): Dashboard {
  const inMonth = (m: string) => all.filter((e) => monthOf(e.date) === m);
  const sum = (list: Expense[]) => list.reduce((a, e) => a + e.amountCents, 0);
  const current = inMonth(month);

  const group = <K extends string>(key: (e: Expense) => K) => {
    const map = new Map<K, { totalCents: number; count: number }>();
    for (const e of current) {
      const row = map.get(key(e)) ?? { totalCents: 0, count: 0 };
      row.totalCents += e.amountCents;
      row.count += 1;
      map.set(key(e), row);
    }
    return [...map.entries()].sort((a, b) => b[1].totalCents - a[1].totalCents);
  };

  return {
    month,
    totalCents: sum(current),
    count: current.length,
    previousTotalCents: sum(inMonth(addMonths(month, -1))),
    byCategory: group((e) => e.category).map(([category, v]) => ({ category, ...v })),
    byMember: MEMBERS.map((m) => {
      const mine = current.filter((e) => e.memberId === m.id);
      return { memberId: m.id, totalCents: sum(mine), count: mine.length };
    }),
    trend: Array.from({ length: 6 }, (_, i) => {
      const m = addMonths(month, i - 5);
      return { month: m, totalCents: sum(inMonth(m)) };
    }),
  };
}
