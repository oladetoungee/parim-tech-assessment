import "server-only";
import { and, eq } from "drizzle-orm";
import type { Expense, ExpenseInput } from "@/lib/schemas/expense";
import type { FieldErrors } from "@/server/http";
import { db } from "@/server/db";
import { expenses, members } from "@/server/db/schema";
import { decideCreate, decideUpdate, findDuplicate, needsDuplicateCheck, toRow } from "./rules";

/*
 * Writes. Each runs in one libsql write transaction (BEGIN IMMEDIATE), so the rows a rule reads
 * (the id, the version, the member, possible duplicates) cannot change before the write lands,
 * and two people saving at once are handled one after the other.
 */

export type WriteOutcome =
  | { ok: true; status: 200 | 201; expense: Expense }
  | { ok: false; status: 404; code: "not_found"; message: string }
  | { ok: false; status: 409; code: "stale"; message: string; current: Expense }
  | { ok: false; status: 409; code: "duplicate"; message: string; duplicate: Expense }
  | { ok: false; status: 409; code: "id_taken"; message: string }
  | { ok: false; status: 422; code: "invalid"; message: string; fields: FieldErrors };

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Rules that need other rows: the payer must exist, and the expense must not look like a double entry. */
async function checkAgainstOthers(tx: Tx, input: ExpenseInput, current?: Expense): Promise<WriteOutcome | null> {
  const [member] = await tx.select({ id: members.id }).from(members).where(eq(members.id, input.memberId));
  if (!member) {
    return { ok: false, status: 422, code: "invalid", message: "Validation failed", fields: { memberId: ["Choose who paid"] } };
  }
  if (input.allowDuplicate || !needsDuplicateCheck(current, toRow(input))) return null;

  const sameDay = await tx
    .select()
    .from(expenses)
    .where(and(eq(expenses.date, input.date), eq(expenses.memberId, input.memberId)));
  const duplicate = findDuplicate(sameDay, { id: input.id, ...toRow(input) });
  return duplicate
    ? { ok: false, status: 409, code: "duplicate", message: "This looks like an expense that's already saved.", duplicate }
    : null;
}

export function createExpense(input: ExpenseInput): Promise<WriteOutcome> {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(expenses).where(eq(expenses.id, input.id));
    const decision = decideCreate(existing, toRow(input));
    if (decision === "replay") return { ok: true, status: 201, expense: existing! };
    if (decision === "id-taken") {
      return { ok: false, status: 409, code: "id_taken", message: "This expense id is already in use. Reopen the form and try again." };
    }

    const blocked = await checkAgainstOthers(tx, input);
    if (blocked) return blocked;

    const now = Date.now();
    const [created] = await tx
      .insert(expenses)
      .values({ id: input.id, ...toRow(input), version: 1, createdAt: now, updatedAt: now })
      .onConflictDoNothing({ target: expenses.id })
      .returning();
    return { ok: true, status: 201, expense: created! };
  });
}

export function updateExpense(id: string, input: ExpenseInput & { version: number }): Promise<WriteOutcome> {
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(expenses).where(eq(expenses.id, id));
    const decision = decideUpdate(current, { ...toRow(input), version: input.version });
    if (decision === "not-found") return { ok: false, status: 404, code: "not_found", message: "This expense was deleted." };
    if (decision === "replay") return { ok: true, status: 200, expense: current! };
    if (decision === "stale") {
      return { ok: false, status: 409, code: "stale", message: "Someone else changed this expense.", current: current! };
    }

    const blocked = await checkAgainstOthers(tx, input, current);
    if (blocked) return blocked;

    const [updated] = await tx
      .update(expenses)
      .set({ ...toRow(input), version: input.version + 1, updatedAt: Date.now() })
      .where(and(eq(expenses.id, id), eq(expenses.version, input.version)))
      .returning();
    return { ok: true, status: 200, expense: updated! };
  });
}

/** Idempotent: deleting something already gone is still a success. */
export async function deleteExpense(id: string): Promise<void> {
  await db.delete(expenses).where(eq(expenses.id, id));
}
