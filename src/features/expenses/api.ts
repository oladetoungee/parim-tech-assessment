/*
 * The browser's side of the route handlers. Responses are checked against the shared schemas,
 * so a change on one side that the other doesn't know about fails loudly instead of rendering junk.
 */
import { z } from "zod";
import {
  dashboardSchema,
  expensePageSchema,
  expenseSchema,
  memberSchema,
  type Expense,
  type ExpenseRequest,
} from "@/lib/schemas/expense";

export type ApiErrorCode = "not_found" | "stale" | "duplicate" | "id_taken" | "invalid";

/** A non-2xx answer. `fields` uses the form's field names, `current`/`duplicate` come with a 409. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: ApiErrorCode,
    readonly fields?: Record<string, string[]>,
    readonly current?: Expense,
    readonly duplicate?: Expense,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const errorBody = z
  .object({
    error: z.string().optional(),
    code: z.enum(["not_found", "stale", "duplicate", "id_taken", "invalid"]).optional(),
    fields: z.record(z.string(), z.array(z.string())).optional(),
    current: expenseSchema.optional(),
    duplicate: expenseSchema.optional(),
  })
  .catch({});

async function request<T>(path: string, schema: z.ZodType<T> | null, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: init?.body ? { "content-type": "application/json" } : undefined,
    });
  } catch {
    throw new ApiError("We couldn't reach the server. Check your connection and try again.", 0);
  }

  if (!response.ok) {
    const body = errorBody.parse(await response.json().catch(() => ({})));
    throw new ApiError(
      body.error ?? "Something went wrong. Try again.",
      response.status,
      body.code ?? (response.status === 422 ? "invalid" : undefined),
      body.fields,
      body.current,
      body.duplicate,
    );
  }
  return schema ? schema.parse(await response.json()) : (undefined as T);
}

const send = (method: "POST" | "PUT", body: ExpenseRequest): RequestInit => ({ method, body: JSON.stringify(body) });

export const api = {
  members: () => request("/api/members", z.array(memberSchema)),
  expensePage: (page: number, pageSize: number) =>
    request(`/api/expenses?page=${page}&pageSize=${pageSize}`, expensePageSchema),
  expenseMonth: (month: string) => request(`/api/expenses?month=${month}`, z.array(expenseSchema)),
  dashboard: (month: string) => request(`/api/dashboard?month=${month}`, dashboardSchema),
  create: (body: ExpenseRequest) => request("/api/expenses", expenseSchema, send("POST", body)),
  update: (body: ExpenseRequest) => request(`/api/expenses/${body.id}`, expenseSchema, send("PUT", body)),
  remove: (id: string) => request(`/api/expenses/${id}`, null, { method: "DELETE" }),
};

/**
 * Reads retry network and server failures (up to TanStack's usual 3 tries). An answer like 404 or
 * 422, or a body that doesn't match the schema, will be the same next time, so it shows at once.
 */
export function shouldRetry(failures: number, error: unknown): boolean {
  const transient = error instanceof ApiError && (error.status === 0 || error.status >= 500);
  return transient && failures < 3;
}
