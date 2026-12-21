import type { z } from "zod";
import { ApiError } from "@/lib/api-error";
import {
  apiErrorSchema,
  employeeSearchSchema,
  IDEMPOTENCY_HEADER,
  monthBudgetSchema,
  saveShiftResponseSchema,
  shiftSchema,
  sitesSchema,
  weekSchema,
  type EmployeeSearchQuery,
} from "@/lib/schemas/api";
import type { ShiftFormValues } from "@/lib/schemas/shift-form";

/**
 * The client for the shifts API. Each call mirrors one Route Handler and
 * checks the answer against the same Zod schema the server answers with.
 * A failed call throws an ApiError carrying the server's `{ error }` body.
 */

export type EmployeeSearchParams = EmployeeSearchQuery & { q: string };

async function request<S extends z.ZodType>(schema: S, path: string, init?: RequestInit): Promise<z.infer<S>> {
  let response: Response;
  try {
    response = await fetch(path, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  } catch {
    throw new ApiError(0, { error: { code: "INTERNAL", message: "We couldn't reach the server. Check your connection." } });
  }
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(body);
    throw new ApiError(
      response.status,
      parsed.success ? parsed.data : { error: { code: "INTERNAL", message: "Something went wrong on our side." } },
    );
  }
  return schema.parse(body);
}

function query(params: Record<string, string | undefined>) {
  const entries = Object.entries(params).filter((e): e is [string, string] => !!e[1]);
  return new URLSearchParams(entries).toString();
}

export const shiftsApi = {
  /** GET /api/weeks/:monday */
  getWeek(monday: string) {
    return request(weekSchema, `/api/weeks/${monday}`);
  },

  /** GET /api/shifts/:id */
  getShift(id: string) {
    return request(shiftSchema, `/api/shifts/${encodeURIComponent(id)}`);
  },

  /** GET /api/sites */
  getSites() {
    return request(sitesSchema, "/api/sites");
  },

  /** GET /api/employees?q=&start=&end=&excludeShiftId= */
  searchEmployees(params: EmployeeSearchParams) {
    return request(employeeSearchSchema, `/api/employees?${query(params)}`);
  },

  /** GET /api/budget/month?date= */
  getMonthBudget(date: string) {
    return request(monthBudgetSchema, `/api/budget/month?${query({ date })}`);
  },

  /** POST /api/shifts with an Idempotency-Key header, so a repeated request is ignored. */
  createShift(values: ShiftFormValues, idempotencyKey: string) {
    return request(saveShiftResponseSchema, "/api/shifts", {
      method: "POST",
      headers: { [IDEMPOTENCY_HEADER]: idempotencyKey },
      body: JSON.stringify(values),
    });
  },

  /** PUT /api/shifts/:id with the version the form was opened at. */
  updateShift(id: string, values: ShiftFormValues) {
    return request(saveShiftResponseSchema, `/api/shifts/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(values),
    });
  },
};
