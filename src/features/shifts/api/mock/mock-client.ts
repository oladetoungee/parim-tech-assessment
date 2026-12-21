import {
  ApiError,
  type ErrorCode,
  type MonthBudgetResponse,
  type SaveShiftResponse,
  type Shift,
} from "@/lib/schemas/api";
import { shiftInputSchema, shiftUpdateSchema, type ShiftInput } from "@/lib/schemas/shift";
import type { z } from "zod";
import {
  overlaps,
  paidMinutes,
  resolveShiftTimes,
  shiftCostCents,
  shiftDay,
  summarizeWeek,
} from "@/lib/shift-rules";
import { londonDate, mondayOf, monthOf } from "@/lib/time";
import type { ApiClient } from "../client";
import { employees, MONTHLY_BUDGET_CENTS, seedShifts, sites, WEEKLY_BUDGET_CENTS, type SeedShift } from "./seed";

// An in-memory stand-in for the API. It keeps the same rules the Route Handlers
// will: validation with the shared schema, overlap checks, versions and
// idempotency keys. A scenario forces a UI state so every state can be seen.

export const scenarios = {
  live: "Live data",
  slow: "Slow network",
  loading: "Week loading",
  empty: "Empty week",
  error: "Week fails to load",
  "save-conflict": "Save: schedule conflict",
  "save-stale": "Save: edited by someone else",
  "save-error": "Save: server error",
} as const;

export type Scenario = keyof typeof scenarios;

export const isScenario = (value: unknown): value is Scenario =>
  typeof value === "string" && Object.hasOwn(scenarios, value);

type Options = {
  scenario?: Scenario;
  now?: () => Date;
  /** Milliseconds each call takes. */
  latency?: number;
};

const fail = (status: number, code: ErrorCode, message: string, extra: Partial<ApiError["body"]> = {}): never => {
  throw new ApiError(status, { code, message, ...extra });
};

export type MockApi = {
  client: ApiClient;
  getScenario: () => Scenario;
  setScenario: (scenario: Scenario) => void;
};

export function createMockApi({ scenario = "live", now = () => new Date(), latency = 350 }: Options = {}): MockApi {
  let current = scenario;
  const getScenario = () => current;
  const store: SeedShift[] = seedShifts(mondayOf(londonDate(now())), now());
  const idempotent = new Map<string, SaveShiftResponse>();
  let nextId = store.length + 1;

  const wait = async () => {
    const scenario = getScenario();
    if (scenario === "loading") return new Promise<never>(() => {});
    await new Promise((r) => setTimeout(r, scenario === "slow" ? 2500 : latency));
  };

  const toShift = (s: SeedShift): Shift => {
    const minutes = paidMinutes(s);
    return {
      ...s,
      assignees: s.assignees.map((a) => {
        const e = employees.find((x) => x.id === a.employeeId)!;
        return { ...a, name: e.name, role: e.role, avatarUrl: e.avatarUrl };
      }),
      paidMinutes: minutes,
      costCents: shiftCostCents(
        minutes,
        s.assignees.map((a) => a.rateCents),
      ),
    };
  };

  const monthSpend = (month: string) =>
    store
      .map(toShift)
      .filter((s) => monthOf(shiftDay(s)) === month)
      .reduce((sum, s) => sum + s.costCents, 0);

  /** Over the day's share of the weekly budget, or the month over its budget. */
  const isOverBudget = (shift: Shift) => {
    const day = shiftDay(shift);
    const week = summarizeWeek(mondayOf(day), store.map(toShift), WEEKLY_BUDGET_CENTS);
    const dayOver = week.days.find((d) => d.date === day)?.overBudget ?? false;
    return dayOver || monthSpend(monthOf(day)) > MONTHLY_BUDGET_CENTS;
  };

  const validate = <T,>(schema: z.ZodType<T>, input: unknown): T => {
    const result = schema.safeParse(input);
    if (result.success) return result.data;
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues) fields[issue.path.map(String).join(".")] ??= issue.message;
    return fail(400, "VALIDATION", "Some fields need fixing", { fields });
  };

  const checkConflicts = (input: ShiftInput, startsAt: Date, endsAt: Date, excludeId?: string) => {
    const scenario = getScenario();
    const clashing = input.assigneeIds.filter((id) =>
      store.some(
        (s) => s.id !== excludeId && s.assignees.some((a) => a.employeeId === id) && overlaps(s, { startsAt, endsAt }),
      ),
    );
    if (scenario === "save-conflict" && clashing.length === 0 && input.assigneeIds.length) {
      clashing.push(input.assigneeIds[0]);
    }
    if (clashing.length) {
      const people = clashing.map((id) => ({ employeeId: id, name: employees.find((e) => e.id === id)?.name ?? id }));
      const names = people.map((p) => p.name).join(", ");
      fail(409, "SCHEDULE_CONFLICT", `${names} ${people.length > 1 ? "are" : "is"} already on a shift at this time`, {
        conflicts: people,
      });
    }
  };

  const toRecord = (input: ShiftInput, existing?: SeedShift): Omit<SeedShift, "id" | "version"> => {
    const resolved = resolveShiftTimes(input);
    if (!resolved.ok) return fail(400, "VALIDATION", "Some fields need fixing", { fields: resolved.errors });
    const { startsAt, endsAt, breakStart, breakEnd } = resolved.times;
    return {
      siteId: input.siteId,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      breakStart: breakStart?.toISOString() ?? null,
      breakEnd: breakEnd?.toISOString() ?? null,
      isOpen: input.isOpen,
      notes: input.notes,
      updatedAt: now().toISOString(),
      assignees: input.assigneeIds.map(
        (id) =>
          existing?.assignees.find((a) => a.employeeId === id) ?? {
            employeeId: id,
            status: "pending" as const,
            rateCents: employees.find((e) => e.id === id)?.hourlyRateCents ?? 0,
          },
      ),
    };
  };

  const failSave = () => {
    if (getScenario() === "save-error") fail(500, "INTERNAL", "Something went wrong on our side. Try again.");
  };

  const client: ApiClient = {
    async getWeek(monday) {
      await wait();
      const scenario = getScenario();
      if (scenario === "error") fail(500, "INTERNAL", "The week couldn't be loaded");
      const shifts =
        scenario === "empty" ? [] : store.map(toShift).filter((s) => mondayOf(shiftDay(s)) === monday);
      shifts.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      return { weekStart: monday, shifts, ...summarizeWeek(monday, shifts, WEEKLY_BUDGET_CENTS) };
    },

    async getShift(id) {
      await wait();
      const s = store.find((x) => x.id === id);
      if (!s) return fail(404, "NOT_FOUND", "This shift doesn't exist any more");
      return { shift: toShift(s) };
    },

    async createShift(raw, key) {
      await wait();
      const done = idempotent.get(key);
      if (done) return done;
      failSave();
      const input = validate(shiftInputSchema, raw);
      const record = toRecord(input);
      checkConflicts(input, new Date(record.startsAt), new Date(record.endsAt));
      const saved: SeedShift = { ...record, id: `shift-${nextId++}`, version: 1 };
      store.push(saved);
      const shift = toShift(saved);
      const response = { shift, overBudget: isOverBudget(shift) };
      idempotent.set(key, response);
      return response;
    },

    async updateShift(id, raw) {
      await wait();
      const index = store.findIndex((x) => x.id === id);
      if (index === -1) return fail(404, "NOT_FOUND", "This shift doesn't exist any more");
      failSave();
      const input = validate(shiftUpdateSchema, raw);
      if (getScenario() === "save-stale" || input.version !== store[index].version) {
        fail(409, "STALE_VERSION", "Someone else changed this shift after you opened it");
      }
      const record = toRecord(input, store[index]);
      checkConflicts(input, new Date(record.startsAt), new Date(record.endsAt), id);
      store[index] = { ...record, id, version: store[index].version + 1 };
      const shift = toShift(store[index]);
      return { shift, overBudget: isOverBudget(shift) };
    },

    async searchEmployees({ q, start, end, excludeShiftId }) {
      await wait();
      const query = q.trim().toLowerCase();
      const window = start && end ? { startsAt: start, endsAt: end } : null;
      return {
        employees: employees
          .filter((e) => !query || e.name.toLowerCase().includes(query) || e.role.toLowerCase().includes(query))
          .map((e) => ({
            ...e,
            conflict:
              !!window &&
              store.some(
                (s) =>
                  s.id !== excludeShiftId && s.assignees.some((a) => a.employeeId === e.id) && overlaps(s, window),
              ),
          })),
      };
    },

    async getSites() {
      await wait();
      return { sites };
    },

    async getMonthBudget(date): Promise<MonthBudgetResponse> {
      await wait();
      const month = monthOf(date);
      return { month, spentCents: monthSpend(month), budgetCents: MONTHLY_BUDGET_CENTS };
    },
  };

  return {
    client,
    getScenario,
    setScenario: (next) => {
      current = next;
    },
  };
}
