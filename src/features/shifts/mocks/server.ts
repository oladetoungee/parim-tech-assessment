import { addDays, londonParts } from "@/lib/format";
import type {
  Assignee,
  EmployeeSearchResult,
  MonthBudget,
  SaveShiftResponse,
  Shift,
  Site,
  Week,
} from "@/lib/schemas/api";
import type { ShiftFormValues } from "@/lib/schemas/shift-form";
import {
  CONFLICTED_EMPLOYEE_ID,
  MONTH_SPENT_CENTS,
  MONTHLY_BUDGET_CENTS,
  WEEKLY_BUDGET_CENTS,
  employees,
  sites,
  weekTemplate,
} from "./fixtures";

/**
 * An in-memory stand-in for the API, used until step 2 brings the Route Handlers.
 * It answers with the same shapes. Its sums for hours and cost are naive
 * placeholders so the screens have numbers to show; the real rules (clock
 * changes, the overlap check, budgets) belong to the server in step 2.
 */

const store = new Map<string, Shift>();
const seededWeeks = new Set<string>();
const idempotent = new Map<string, SaveShiftResponse>();
let createdCount = 0;

/** A Europe/London wall-clock time as a UTC ISO string. */
function londonToUtc(date: string, time: string) {
  const guess = Date.parse(`${date}T${time}:00Z`);
  const local = londonParts(new Date(guess));
  const offset = Date.parse(`${local.date}T${local.time}:00Z`) - guess;
  return new Date(guess - offset).toISOString();
}

function minutesBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
}

function toAssignee(employeeId: string, status: Assignee["status"]): Assignee {
  const e = employees.find((x) => x.id === employeeId);
  if (!e) throw new Error(`Unknown employee ${employeeId}`);
  return { employeeId, name: e.name, role: e.role, avatarUrl: e.avatarUrl, status, rateCents: e.hourlyRateCents };
}

type ShiftInput = Omit<Shift, "durationMinutes" | "costCents">;

function withTotals(input: ShiftInput): Shift {
  const breakMinutes = input.breakStart && input.breakEnd ? minutesBetween(input.breakStart, input.breakEnd) : 0;
  const durationMinutes = Math.max(0, minutesBetween(input.startsAt, input.endsAt) - breakMinutes);
  const hourlyCents = input.assignees.reduce((sum, a) => sum + a.rateCents, 0);
  return { ...input, durationMinutes, costCents: Math.round((hourlyCents * durationMinutes) / 60) };
}

function seedWeek(monday: string) {
  if (seededWeeks.has(monday)) return;
  seededWeeks.add(monday);
  const threeDaysAgo = new Date(Date.now() - 3 * 86_400_000).toISOString();
  weekTemplate.forEach((t, i) => {
    const startDate = addDays(monday, t.day);
    const endDate = addDays(startDate, t.endDayOffset ?? 0);
    const id = `${monday}-${i + 1}`;
    store.set(
      id,
      withTotals({
        id,
        siteId: t.siteId,
        startsAt: londonToUtc(startDate, t.start),
        endsAt: londonToUtc(endDate, t.end),
        breakStart: t.breakStart ? londonToUtc(startDate, t.breakStart) : null,
        breakEnd: t.breakEnd ? londonToUtc(startDate, t.breakEnd) : null,
        isOpen: t.people.length === 0,
        notes: t.notes ?? "",
        version: 1,
        updatedAt: threeDaysAgo,
        assignees: t.people.map(([employeeId, status]) => toAssignee(employeeId, status)),
      }),
    );
  });
}

function fromForm(values: ShiftFormValues, base: { id: string; version: number; previous?: Shift }): Shift {
  const endDate = values.sameDay ? values.startDate : values.endDate;
  // A break that starts before the shift's start time is taken to be after midnight.
  const breakDate = (time: string) => (time < values.startTime ? endDate : values.startDate);
  const assigneeIds = values.isOpen ? [] : values.assigneeIds;
  return withTotals({
    id: base.id,
    siteId: values.siteId,
    startsAt: londonToUtc(values.startDate, values.startTime),
    endsAt: londonToUtc(endDate, values.endTime),
    breakStart: values.hasBreak ? londonToUtc(breakDate(values.breakStart), values.breakStart) : null,
    breakEnd: values.hasBreak ? londonToUtc(breakDate(values.breakEnd), values.breakEnd) : null,
    isOpen: assigneeIds.length === 0,
    notes: values.notes,
    version: base.version,
    updatedAt: new Date().toISOString(),
    assignees: assigneeIds.map((employeeId) => {
      const kept = base.previous?.assignees.find((a) => a.employeeId === employeeId);
      return kept ?? toAssignee(employeeId, "pending");
    }),
  });
}

function shiftsInWeek(monday: string) {
  const sunday = addDays(monday, 6);
  return [...store.values()]
    .filter((s) => {
      const day = londonParts(s.startsAt).date;
      return day >= monday && day <= sunday;
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export const mockServer = {
  week(monday: string, { empty = false } = {}): Week {
    seedWeek(monday);
    const shifts = empty ? [] : shiftsInWeek(monday);
    const dayShare = WEEKLY_BUDGET_CENTS / 7;
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      const onDay = shifts.filter((s) => londonParts(s.startsAt).date === date);
      const costCents = onDay.reduce((sum, s) => sum + s.costCents, 0);
      return {
        date,
        minutes: onDay.reduce((sum, s) => sum + s.durationMinutes, 0),
        costCents,
        overBudget: costCents > dayShare,
      };
    });
    const totalCostCents = days.reduce((sum, d) => sum + d.costCents, 0);
    return {
      weekStart: monday,
      days,
      shifts,
      totalCostCents,
      budgetCents: WEEKLY_BUDGET_CENTS,
      overBudget: totalCostCents > WEEKLY_BUDGET_CENTS,
    };
  },

  shift(id: string): Shift | undefined {
    const monday = id.match(/^(\d{4}-\d{2}-\d{2})-\d+$/)?.[1];
    if (monday) seedWeek(monday);
    return store.get(id);
  },

  sites(): Site[] {
    return sites;
  },

  searchEmployees({ q, start }: { q: string; start?: string }): EmployeeSearchResult[] {
    const query = q.trim().toLowerCase();
    return employees
      .filter((e) => e.name.toLowerCase().includes(query))
      .map((e) => ({ ...e, conflict: !!start && e.id === CONFLICTED_EMPLOYEE_ID }));
  },

  monthBudget(date: string): MonthBudget {
    const [y, m, d] = date.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return {
      month: date.slice(0, 7),
      spentCents: MONTH_SPENT_CENTS,
      budgetCents: MONTHLY_BUDGET_CENTS,
      daysLeft: daysInMonth - d,
      overBudget: MONTH_SPENT_CENTS > MONTHLY_BUDGET_CENTS,
    };
  },

  create(values: ShiftFormValues, idempotencyKey: string): SaveShiftResponse {
    const repeat = idempotent.get(idempotencyKey);
    if (repeat) return repeat;
    createdCount += 1;
    const shift = fromForm(values, { id: `new-${createdCount}`, version: 1 });
    store.set(shift.id, shift);
    const response = { shift, overBudget: MONTH_SPENT_CENTS + shift.costCents > MONTHLY_BUDGET_CENTS };
    idempotent.set(idempotencyKey, response);
    return response;
  },

  update(id: string, values: ShiftFormValues): SaveShiftResponse | undefined {
    const previous = mockServer.shift(id);
    if (!previous) return undefined;
    const shift = fromForm(values, { id, version: previous.version + 1, previous });
    store.set(id, shift);
    return { shift, overBudget: MONTH_SPENT_CENTS + shift.costCents > MONTHLY_BUDGET_CENTS };
  },
};
