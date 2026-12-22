import { and, asc, eq, gte, lte, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { employees, entries, teams } from "@/db/schema";
import { monthName, monthOf, monthYear } from "./dates";
import { checkEntry, hoursInMonth, isOverContract, monthRange, summarize, type Booking } from "./rules";
import type { Entry, Schedule } from "./types";
import { entryInputSchema, monthSchema, type EntryInput } from "./validation";

/* Database work behind the route handlers. Writes check the rules inside one
   write transaction, so two saves cannot both pass the overlap check. */

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: { message: string; field?: string },
  ) {
    super(body.message);
  }
}

/** Runs a handler and turns an HttpError into its JSON response. */
export async function respond(run: () => Promise<Response>) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof HttpError) return Response.json(error.body, { status: error.status });
    throw error;
  }
}

export function parseMonth(value: string | null) {
  const month = monthSchema.safeParse(value);
  if (!month.success) throw new HttpError(400, { message: "Use a month like 2026-04." });
  return month.data;
}

export async function parseEntry(request: Request) {
  const input = entryInputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) throw new HttpError(400, { message: z.prettifyError(input.error) });
  return input.data;
}

export async function getSchedule(month: string): Promise<Schedule> {
  const range = monthRange(month);
  const [teamRows, employeeRows, entryRows] = await Promise.all([
    db.select().from(teams).orderBy(asc(teams.name)),
    db.select().from(employees).orderBy(asc(employees.name)),
    db
      .select()
      .from(entries)
      .where(and(lte(entries.startDate, range.endDate), gte(entries.endDate, range.startDate)))
      .orderBy(asc(entries.startDate)),
  ]);

  return {
    month,
    teams: teamRows.map((team) => ({
      ...team,
      employees: employeeRows
        .filter((employee) => employee.teamId === team.id)
        .map((employee) => {
          const monthHours = hoursInMonth(
            entryRows.filter((entry) => entry.employeeId === employee.id),
            month,
          );
          return { ...employee, monthHours, overContract: isOverContract(monthHours, employee.contractedHours) };
        }),
    })),
    entries: entryRows,
    summary: summarize(entryRows, month),
  };
}

export const createEntry = (input: EntryInput) => writeEntry(input, null);
export const updateEntry = (id: string, input: EntryInput) => writeEntry(input, id);

async function writeEntry(input: EntryInput, id: string | null) {
  return db.transaction(async (tx) => {
    if (id) {
      const [existing] = await tx.select({ id: entries.id }).from(entries).where(eq(entries.id, id));
      if (!existing) throw new HttpError(404, { message: "This entry no longer exists." });
    }
    const [employee] = await tx.select().from(employees).where(eq(employees.id, input.employeeId));
    if (!employee) throw new HttpError(404, { field: "employeeId", message: "This person does not exist." });

    // The entry being edited never conflicts with itself.
    const others = await tx
      .select()
      .from(entries)
      .where(and(eq(entries.employeeId, input.employeeId), id ? ne(entries.id, id) : undefined));
    const error = checkEntry(input, others);
    if (error) throw new HttpError(422, error);

    const [entry] = id
      ? await tx.update(entries).set(input).where(eq(entries.id, id)).returning()
      : await tx.insert(entries).values(input).returning();
    const bookings: Booking[] = [...others, entry];
    return { entry: entry as Entry, warning: overContractWarning(employee, bookings, entry) };
  });
}

/** Rule 5: saves anyway, and says which month went over. */
function overContractWarning(
  employee: { name: string; contractedHours: number | null },
  bookings: Booking[],
  entry: Booking,
) {
  for (const month of new Set([monthOf(entry.startDate), monthOf(entry.endDate)])) {
    const hours = hoursInMonth(bookings, month);
    if (isOverContract(hours, employee.contractedHours)) {
      return `${employee.name} is over contract in ${monthName(month)} ${monthYear(month)}: ${hours} / ${employee.contractedHours}h.`;
    }
  }
  return null;
}

export async function deleteEntry(id: string) {
  const deleted = await db.delete(entries).where(eq(entries.id, id)).returning({ id: entries.id });
  if (deleted.length === 0) throw new HttpError(404, { message: "This entry no longer exists." });
}
