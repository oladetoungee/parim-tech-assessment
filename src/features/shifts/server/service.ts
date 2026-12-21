import "server-only";
import { and, asc, eq, gt, gte, inArray, like, lt, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { budgets, employees, shiftAssignees, shifts, sites } from "@/db/schema";
import { londonParts } from "@/lib/format";
import { monthOf, shiftCostCents, summarizeWeek, weekRange } from "@/lib/rules/budget";
import { paidMinutes, resolveShiftTimes } from "@/lib/rules/time";
import type { EmployeeSearchResult, MonthBudget, SaveShiftResponse, Shift, Site, Week } from "@/lib/schemas/api";
import type { ShiftFormValues } from "@/lib/schemas/shift-form";
import { apiError } from "@/lib/server/http";

/**
 * The shifts API's reads and writes. The Route Handlers parse the request,
 * call one of these, and send back what it returns. Input is already valid
 * against the shared schemas; the checks here are the ones that need the database.
 */

type Db = typeof db;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Executor = Db | Tx;

const SEARCH_LIMIT = 20;

/* Reads */

async function loadShifts(ex: Executor, where: ReturnType<typeof and>): Promise<Shift[]> {
  const rows = await ex.query.shifts.findMany({
    where,
    with: { assignees: { with: { employee: true } } },
    orderBy: [asc(shifts.startsAt), asc(shifts.id)],
  });
  return rows.map((row) => {
    const durationMinutes = paidMinutes(row);
    const assignees = row.assignees
      .map((a) => ({
        employeeId: a.employeeId,
        name: a.employee.name,
        role: a.employee.role,
        avatarUrl: a.employee.avatarUrl,
        status: a.status,
        rateCents: a.rateCents,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      id: row.id,
      siteId: row.siteId,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt.toISOString(),
      breakStart: row.breakStart?.toISOString() ?? null,
      breakEnd: row.breakEnd?.toISOString() ?? null,
      isOpen: row.isOpen,
      notes: row.notes,
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
      durationMinutes,
      costCents: shiftCostCents(
        assignees.map((a) => a.rateCents),
        durationMinutes,
      ),
      assignees,
    };
  });
}

async function loadBudgets(ex: Executor) {
  const rows = await ex.select().from(budgets);
  const amount = (period: "week" | "month") => rows.find((r) => r.period === period)?.amountCents ?? 0;
  return { weekCents: amount("week"), monthCents: amount("month") };
}

export async function getWeek(monday: string): Promise<Week> {
  const { start, end } = weekRange(monday);
  const [weekShifts, budget] = await Promise.all([
    loadShifts(db, and(gte(shifts.startsAt, start), lt(shifts.startsAt, end))),
    loadBudgets(db),
  ]);
  return {
    weekStart: monday,
    shifts: weekShifts,
    ...summarizeWeek(monday, weekShifts, budget.weekCents),
    budgetCents: budget.weekCents,
  };
}

export async function getShift(id: string): Promise<Shift> {
  const [shift] = await loadShifts(db, and(eq(shifts.id, id)));
  if (!shift) throw apiError("NOT_FOUND", "This shift no longer exists.");
  return shift;
}

export async function listSites(): Promise<Site[]> {
  return db.select().from(sites).orderBy(asc(sites.name));
}

/** The month's spend so far: every shift that starts in it, at the rates its people were assigned at. */
export async function getMonthBudget(date: string, ex: Executor = db): Promise<MonthBudget> {
  const month = monthOf(date);
  const [monthShifts, budget] = await Promise.all([
    loadShifts(ex, and(gte(shifts.startsAt, month.start), lt(shifts.startsAt, month.end))),
    loadBudgets(ex),
  ]);
  const spentCents = monthShifts.reduce((sum, s) => sum + s.costCents, 0);
  return {
    month: month.month,
    spentCents,
    budgetCents: budget.monthCents,
    daysLeft: month.daysLeft,
    overBudget: spentCents > budget.monthCents,
  };
}

/**
 * Who among these people is already in a shift that overlaps the range.
 * Back-to-back shifts don't overlap: one ending at 17:00 and the next starting at 17:00 are fine.
 */
async function busyEmployeeIds(
  ex: Executor,
  employeeIds: string[],
  range: { start: Date; end: Date },
  excludeShiftId?: string,
) {
  if (employeeIds.length === 0) return [];
  const rows = await ex
    .selectDistinct({ employeeId: shiftAssignees.employeeId })
    .from(shiftAssignees)
    .innerJoin(shifts, eq(shifts.id, shiftAssignees.shiftId))
    .where(
      and(
        inArray(shiftAssignees.employeeId, employeeIds),
        lt(shifts.startsAt, range.end),
        gt(shifts.endsAt, range.start),
        excludeShiftId ? ne(shifts.id, excludeShiftId) : undefined,
      ),
    );
  return rows.map((r) => r.employeeId);
}

export async function searchEmployees(params: {
  q: string;
  start?: string;
  end?: string;
  excludeShiftId?: string;
}): Promise<EmployeeSearchResult[]> {
  const pattern = `%${params.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const found = await db
    .select()
    .from(employees)
    .where(params.q ? sql`${like(employees.name, pattern)} escape '\\'` : undefined)
    .orderBy(asc(employees.name))
    .limit(SEARCH_LIMIT);
  const busy =
    params.start && params.end
      ? new Set(
          await busyEmployeeIds(
            db,
            found.map((e) => e.id),
            { start: new Date(params.start), end: new Date(params.end) },
            params.excludeShiftId,
          ),
        )
      : new Set<string>();
  return found.map((e) => ({ ...e, conflict: busy.has(e.id) }));
}

/* Writes */

function conflictMessage(names: string[]) {
  if (names.length === 1) return `${names[0]} is already in an overlapping shift.`;
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)} are already in overlapping shifts.`;
}

type SaveInput =
  | { kind: "create"; values: ShiftFormValues; idempotencyKey?: string }
  | { kind: "update"; id: string; values: ShiftFormValues };

/**
 * Creates or updates a shift. Everything runs in one write transaction, so
 * the overlap check and the write can't be split by another save: of two
 * managers booking the same person at once, the second gets a 409.
 */
export async function saveShift(input: SaveInput): Promise<{ saved: SaveShiftResponse; replayed: boolean }> {
  const { values } = input;
  const resolved = resolveShiftTimes(values);
  if (!resolved.ok) {
    // The shared schema has already run these rules, so this only guards against a caller that skipped it.
    throw apiError("VALIDATION", "Some fields need fixing.", {
      fields: Object.fromEntries(resolved.issues.map((i) => [i.path, i.message])),
    });
  }
  const times = resolved.times;
  const assigneeIds = values.isOpen ? [] : values.assigneeIds;

  return withLockRetry(() =>
    db.transaction(async (tx) => {
      // A repeated create returns the shift the first request made.
      if (input.kind === "create" && input.idempotencyKey) {
        const [existing] = await tx
          .select({ id: shifts.id })
          .from(shifts)
          .where(eq(shifts.idempotencyKey, input.idempotencyKey));
        if (existing) return { saved: await afterSave(tx, existing.id), replayed: true };
      }

      let current: { version: number } | undefined;
      if (input.kind === "update") {
        [current] = await tx.select({ version: shifts.version }).from(shifts).where(eq(shifts.id, input.id));
        if (!current) throw apiError("NOT_FOUND", "This shift no longer exists.");
        if (values.version === undefined) {
          throw apiError("VALIDATION", "Send the version the shift was opened at.", {
            fields: { version: "Required when editing" },
          });
        }
        if (values.version !== current.version) {
          throw apiError("STALE_VERSION", "Someone else edited this shift. Reload it to see their changes.");
        }
      }

      const [site] = await tx.select({ id: sites.id }).from(sites).where(eq(sites.id, values.siteId));
      if (!site) throw apiError("VALIDATION", "Some fields need fixing.", { fields: { siteId: "This site doesn't exist" } });

      const people =
        assigneeIds.length > 0 ? await tx.select().from(employees).where(inArray(employees.id, assigneeIds)) : [];
      if (people.length !== assigneeIds.length) {
        throw apiError("VALIDATION", "Some fields need fixing.", {
          fields: { assigneeIds: "Someone on this shift isn't an employee" },
        });
      }

      const busy = await busyEmployeeIds(
        tx,
        assigneeIds,
        { start: times.startsAt, end: times.endsAt },
        input.kind === "update" ? input.id : undefined,
      );
      if (busy.length > 0) {
        const names = people.filter((p) => busy.includes(p.id)).map((p) => p.name);
        throw apiError("SCHEDULE_CONFLICT", conflictMessage(names), { employeeIds: busy });
      }

      const row = {
        siteId: values.siteId,
        ...times,
        isOpen: assigneeIds.length === 0,
        notes: values.notes,
        updatedAt: new Date(),
      };

      let id: string;
      if (input.kind === "create") {
        id = crypto.randomUUID();
        await tx.insert(shifts).values({ id, ...row, version: 1, idempotencyKey: input.idempotencyKey ?? null });
      } else {
        id = input.id;
        const updated = await tx
          .update(shifts)
          .set({ ...row, version: sql`${shifts.version} + 1` })
          .where(and(eq(shifts.id, id), eq(shifts.version, current!.version)))
          .returning({ id: shifts.id });
        if (updated.length === 0) {
          throw apiError("STALE_VERSION", "Someone else edited this shift. Reload it to see their changes.");
        }
      }

      // People who stay keep their status and the rate they were assigned at; new people start pending at today's rate.
      const kept = await tx.select().from(shiftAssignees).where(eq(shiftAssignees.shiftId, id));
      const removed = kept.filter((a) => !assigneeIds.includes(a.employeeId)).map((a) => a.employeeId);
      if (removed.length > 0) {
        await tx
          .delete(shiftAssignees)
          .where(and(eq(shiftAssignees.shiftId, id), inArray(shiftAssignees.employeeId, removed)));
      }
      const added = people.filter((p) => !kept.some((a) => a.employeeId === p.id));
      if (added.length > 0) {
        await tx.insert(shiftAssignees).values(
          added.map((p) => ({ shiftId: id, employeeId: p.id, status: "pending" as const, rateCents: p.hourlyRateCents })),
        );
      }

      return { saved: await afterSave(tx, id), replayed: false };
    }),
  );
}

const LOCK_RETRIES = 8;

function isLocked(error: unknown) {
  const text = error instanceof Error ? `${(error as { code?: string }).code ?? ""} ${error.message}` : "";
  return /SQLITE_BUSY|database is locked/i.test(text);
}

/**
 * Runs a write transaction again when another one holds the lock. Two saves at
 * once then happen one after the other, and the second sees the first's rows.
 */
async function withLockRetry<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (!isLocked(error) || attempt >= LOCK_RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, 20 * attempt + Math.random() * 20));
    }
  }
}

/** The saved shift, and whether its month is now over budget. Going over budget never blocks a save. */
async function afterSave(tx: Tx, id: string): Promise<SaveShiftResponse> {
  const [shift] = await loadShifts(tx, and(eq(shifts.id, id)));
  const month = await getMonthBudget(londonParts(shift.startsAt).date, tx);
  return { shift, overBudget: month.overBudget };
}
