import { z } from "zod";

// The shapes the API returns. Step 2's Route Handlers return exactly these,
// and the mock API in this step does too.

const isoInstant = z.iso.datetime({ offset: true });
const isoDate = z.iso.date();

export const roleSchema = z.enum(["Waiter", "Waitress", "Bartender", "Chef"]);
export type Role = z.infer<typeof roleSchema>;

export const assigneeStatusSchema = z.enum(["pending", "confirmed"]);
export type AssigneeStatus = z.infer<typeof assigneeStatusSchema>;

export const siteSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
});
export type Site = z.infer<typeof siteSchema>;

export const employeeSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: roleSchema,
  hourlyRateCents: z.number().int().nonnegative(),
  avatarUrl: z.string().nullable(),
});
export type Employee = z.infer<typeof employeeSchema>;

export const assigneeSchema = z.object({
  employeeId: z.string(),
  name: z.string(),
  role: roleSchema,
  avatarUrl: z.string().nullable(),
  status: assigneeStatusSchema,
  /** The employee's rate when they were assigned. */
  rateCents: z.number().int().nonnegative(),
});
export type Assignee = z.infer<typeof assigneeSchema>;

export const shiftSchema = z.object({
  id: z.string(),
  siteId: z.string(),
  startsAt: isoInstant,
  endsAt: isoInstant,
  breakStart: isoInstant.nullable(),
  breakEnd: isoInstant.nullable(),
  isOpen: z.boolean(),
  notes: z.string(),
  version: z.number().int().positive(),
  updatedAt: isoInstant,
  assignees: z.array(assigneeSchema),
  /** Real minutes worked, minus the break. */
  paidMinutes: z.number().int().nonnegative(),
  costCents: z.number().int().nonnegative(),
});
export type Shift = z.infer<typeof shiftSchema>;

export const daySummarySchema = z.object({
  date: isoDate,
  paidMinutes: z.number().int().nonnegative(),
  costCents: z.number().int().nonnegative(),
  /** The day's share of the weekly budget. */
  budgetCents: z.number().int().nonnegative(),
  overBudget: z.boolean(),
});
export type DaySummary = z.infer<typeof daySummarySchema>;

/** GET /api/weeks/:monday */
export const weekResponseSchema = z.object({
  weekStart: isoDate,
  days: z.array(daySummarySchema).length(7),
  shifts: z.array(shiftSchema),
  totalCostCents: z.number().int().nonnegative(),
  budgetCents: z.number().int().nonnegative(),
});
export type WeekResponse = z.infer<typeof weekResponseSchema>;

/** GET /api/shifts/:id */
export const shiftResponseSchema = z.object({ shift: shiftSchema });
export type ShiftResponse = z.infer<typeof shiftResponseSchema>;

/** POST /api/shifts and PUT /api/shifts/:id */
export const saveShiftResponseSchema = z.object({
  shift: shiftSchema,
  overBudget: z.boolean(),
});
export type SaveShiftResponse = z.infer<typeof saveShiftResponseSchema>;

/** GET /api/employees */
export const employeeSearchResultSchema = employeeSchema.extend({
  /** Already in a shift that overlaps the times searched for. */
  conflict: z.boolean(),
});
export type EmployeeSearchResult = z.infer<typeof employeeSearchResultSchema>;
export const employeeSearchResponseSchema = z.object({
  employees: z.array(employeeSearchResultSchema),
});
export type EmployeeSearchResponse = z.infer<typeof employeeSearchResponseSchema>;

/** GET /api/sites */
export const sitesResponseSchema = z.object({ sites: z.array(siteSchema) });
export type SitesResponse = z.infer<typeof sitesResponseSchema>;

/** GET /api/budget/month */
export const monthBudgetResponseSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  spentCents: z.number().int().nonnegative(),
  budgetCents: z.number().int().nonnegative(),
});
export type MonthBudgetResponse = z.infer<typeof monthBudgetResponseSchema>;

export const errorCodeSchema = z.enum([
  "VALIDATION",
  "NOT_FOUND",
  "SCHEDULE_CONFLICT",
  "STALE_VERSION",
  "INTERNAL",
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const apiErrorBodySchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    /** VALIDATION: a message for each field that breaks a rule. */
    fields: z.record(z.string(), z.string()).optional(),
    /** SCHEDULE_CONFLICT: the people who would be in two overlapping shifts. */
    conflicts: z.array(z.object({ employeeId: z.string(), name: z.string() })).optional(),
  }),
});
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody["error"];

  constructor(status: number, body: ApiErrorBody["error"]) {
    super(body.message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  get code(): ErrorCode {
    return this.body.code;
  }
}
