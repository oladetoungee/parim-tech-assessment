/*
 * Small pure decisions the route handlers make. The handlers read the rows inside a write
 * transaction and ask these functions what to do, so every rule that compares one expense with
 * another runs on the server against data nobody else can change until the transaction ends.
 */
import { addMonths, isIsoMonth, type IsoDate, type IsoMonth } from "@/lib/dates";
import { clampPage, parsePageSize } from "@/lib/pagination";
import type { Expense, ExpenseInput } from "@/lib/schemas/expense";

type Content = Pick<Expense, "amountCents" | "date" | "category" | "memberId" | "description">;

/** Same amount, day, category, payer and note. Used to tell a retry from a different expense. */
export function sameContent(a: Content, b: Content): boolean {
  return (
    a.amountCents === b.amountCents &&
    a.date === b.date &&
    a.category === b.category &&
    a.memberId === b.memberId &&
    (a.description ?? null) === (b.description ?? null)
  );
}

export type CreateDecision = "insert" | "replay" | "id-taken";

/**
 * A create sends the id the client made when the form opened. If that id exists already, the
 * request is a retry (same content, answer with the stored row) or a clash (different content).
 */
export function decideCreate(existing: Content | undefined, input: Content): CreateDecision {
  if (!existing) return "insert";
  return sameContent(existing, input) ? "replay" : "id-taken";
}

export type UpdateDecision = "update" | "replay" | "not-found" | "stale";

/**
 * Optimistic concurrency: the client says which version it edited. A newer version means the
 * partner saved first, unless it is exactly the change this request carries (a retry after a
 * lost response), in which case the update already happened.
 */
export function decideUpdate(current: (Content & { version: number }) | undefined, input: Content & { version: number }): UpdateDecision {
  if (!current) return "not-found";
  if (current.version === input.version) return "update";
  if (current.version === input.version + 1 && sameContent(current, input)) return "replay";
  return "stale";
}

/**
 * A likely double entry: another expense on the same day, paid by the same person, with the same
 * amount and category. The note is ignored on purpose ("Coffee" vs "coffee" is still a duplicate).
 */
export function findDuplicate<T extends Content & { id: string }>(candidates: T[], input: Content & { id: string }): T | undefined {
  return candidates.find(
    (c) =>
      c.id !== input.id &&
      c.date === input.date &&
      c.memberId === input.memberId &&
      c.amountCents === input.amountCents &&
      c.category === input.category,
  );
}

/**
 * Whether a save should be checked for duplicates: always on create, and on update only when one of
 * the fields that define a duplicate changed. Fixing the note on an expense the user already
 * confirmed with "save anyway" shouldn't raise the same warning again.
 */
export function needsDuplicateCheck(current: Content | undefined, input: Content): boolean {
  if (!current) return true;
  return (
    current.date !== input.date ||
    current.memberId !== input.memberId ||
    current.amountCents !== input.amountCents ||
    current.category !== input.category
  );
}

/** The row values to write for a validated input. */
export function toRow(input: ExpenseInput): Content {
  const { amountCents, date, category, memberId, description } = input;
  return { amountCents, date, category, memberId, description };
}

/** `[from, to)` for a month: date >= from AND date < to. Works across the year boundary. */
export function monthRange(month: IsoMonth, months = 1): { from: IsoDate; to: IsoDate } {
  return { from: `${month}-01`, to: `${addMonths(month, months)}-01` };
}

export type ListQuery =
  | { mode: "page"; page: number; pageSize: number }
  | { mode: "month"; month: IsoMonth }
  | { mode: "invalid"; field: string; message: string };

/**
 * `?month=2026-12` lists that whole month (the calendar). Otherwise `?page&pageSize` pages through
 * everything; junk page values fall back to the defaults. A month that isn't YYYY-MM is an error
 * rather than silently becoming page 1, because the caller clearly asked for a month.
 */
export function parseListQuery(params: URLSearchParams): ListQuery {
  const month = params.get("month");
  if (month !== null) {
    return isIsoMonth(month) ? { mode: "month", month } : { mode: "invalid", field: "month", message: "Use YYYY-MM" };
  }
  const page = Number(params.get("page") ?? 1);
  return { mode: "page", page: Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1, pageSize: parsePageSize(params.get("pageSize")) };
}

/** The page to serve once the total is known: past the end becomes the last page. */
export function servePage(requested: number, total: number, pageSize: number): { page: number; offset: number } {
  const page = clampPage(requested, total, pageSize);
  return { page, offset: (page - 1) * pageSize };
}
