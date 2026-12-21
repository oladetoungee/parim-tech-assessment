import type { z } from "zod";
import { ApiError } from "@/lib/api-error";
import {
  employeeSearchSchema,
  monthBudgetSchema,
  saveShiftResponseSchema,
  shiftSchema,
  sitesSchema,
  weekSchema,
} from "@/lib/schemas/api";
import type { ShiftFormValues } from "@/lib/schemas/shift-form";
import type { MockState } from "./mocks/mock-state";
import { CONFLICTED_EMPLOYEE_ID, employees } from "./mocks/fixtures";
import { mockServer } from "./mocks/server";

/**
 * The client for the shifts API. Each call mirrors one endpoint from the plan
 * and checks the answer against its Zod schema. For now the answers come from
 * the mock server; step 2 swaps the bodies for fetch calls to the Route Handlers.
 */

const LATENCY_MS = 500;
const failedOnce = new Set<string>();

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function error(status: number, code: ApiError["code"], message: string, extra?: { employeeIds?: string[] }) {
  return new ApiError(status, { error: { code, message, ...extra } });
}

/** Plays the chosen UI state, then answers like the endpoint would. */
async function respond<S extends z.ZodType>(
  schema: S,
  mock: MockState,
  key: string,
  answer: () => unknown,
): Promise<z.infer<S>> {
  if (mock === "loading") return new Promise(() => {});
  await wait(LATENCY_MS);
  // The first load fails, so the error state shows, and Retry then works.
  if (mock === "error" && !failedOnce.has(key)) {
    failedOnce.add(key);
    throw error(500, "INTERNAL", "Something went wrong on our side.");
  }
  return schema.parse(answer());
}

export type EmployeeSearchParams = {
  q: string;
  start?: string;
  end?: string;
  excludeShiftId?: string;
};

export const shiftsApi = {
  /** GET /api/weeks/:monday */
  getWeek(monday: string, mock: MockState) {
    return respond(weekSchema, mock, `week:${monday}`, () => mockServer.week(monday, { empty: mock === "empty" }));
  },

  /** GET /api/shifts/:id */
  getShift(id: string, mock: MockState) {
    return respond(shiftSchema, mock, `shift:${id}`, () => {
      const shift = mockServer.shift(id);
      if (!shift) throw error(404, "NOT_FOUND", "This shift no longer exists.");
      return shift;
    });
  },

  /** GET /api/sites */
  getSites(mock: MockState) {
    return respond(sitesSchema, mock, "sites", () => mockServer.sites());
  },

  /** GET /api/employees?q=&start=&end=&excludeShiftId= */
  searchEmployees(params: EmployeeSearchParams, mock: MockState) {
    return respond(employeeSearchSchema, mock, `employees:${params.q}`, () => mockServer.searchEmployees(params));
  },

  /** GET /api/budget/month?date= */
  getMonthBudget(date: string, mock: MockState) {
    return respond(monthBudgetSchema, mock, `budget:${date}`, () => mockServer.monthBudget(date));
  },

  /** POST /api/shifts with an Idempotency-Key header. */
  async createShift(values: ShiftFormValues, idempotencyKey: string, mock: MockState) {
    await wait(LATENCY_MS * 2);
    failIfAsked(values, mock, { isEdit: false });
    return saveShiftResponseSchema.parse(mockServer.create(values, idempotencyKey));
  },

  /** PUT /api/shifts/:id with the version the form was opened at. */
  async updateShift(id: string, values: ShiftFormValues, mock: MockState) {
    await wait(LATENCY_MS * 2);
    failIfAsked(values, mock, { isEdit: true });
    const response = mockServer.update(id, values);
    if (!response) throw error(404, "NOT_FOUND", "This shift no longer exists.");
    return saveShiftResponseSchema.parse(response);
  },
};

function failIfAsked(values: ShiftFormValues, mock: MockState, { isEdit }: { isEdit: boolean }) {
  if (mock === "save-error") throw error(500, "INTERNAL", "We couldn't save the shift. Try again.");
  if (mock === "stale" && isEdit) {
    throw error(409, "STALE_VERSION", "Someone else edited this shift. Reload it to see their changes.");
  }
  if (mock === "conflict" && !values.isOpen && values.assigneeIds.length > 0) {
    const clash = values.assigneeIds.includes(CONFLICTED_EMPLOYEE_ID) ? CONFLICTED_EMPLOYEE_ID : values.assigneeIds[0];
    const name = employees.find((e) => e.id === clash)?.name ?? "Someone";
    throw error(409, "SCHEDULE_CONFLICT", `${name} is already in an overlapping shift.`, { employeeIds: [clash] });
  }
}
