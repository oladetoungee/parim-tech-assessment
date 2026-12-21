import { z } from "zod";
import { isIsoDate } from "@/lib/format";

/**
 * The shapes the API takes and returns. The client checks every answer against
 * them, and the Route Handlers parse their input with them. Money is in whole
 * cents, times are UTC ISO strings, calendar days are YYYY-MM-DD in Europe/London.
 * The body of a save is the shift form's schema, in ./shift-form.
 */

const id = z.string().min(1);
const cents = z.int().nonnegative();
const isoDateTime = z.iso.datetime();
const isoDate = z.iso.date();

export const roleSchema = z.enum(["Waiter", "Waitress", "Bartender", "Chef"]);
export const assigneeStatusSchema = z.enum(["pending", "confirmed"]);

export const siteSchema = z.object({
  id,
  name: z.string(),
  address: z.string(),
});

export const employeeSchema = z.object({
  id,
  name: z.string(),
  role: roleSchema,
  hourlyRateCents: cents,
  avatarUrl: z.string().nullable(),
});

/** GET /api/employees: each result says whether it clashes with the shift being edited. */
export const employeeSearchResultSchema = employeeSchema.extend({ conflict: z.boolean() });
export const employeeSearchSchema = z.array(employeeSearchResultSchema);

export const assigneeSchema = z.object({
  employeeId: id,
  name: z.string(),
  role: roleSchema,
  avatarUrl: z.string().nullable(),
  status: assigneeStatusSchema,
  /** The rate at the moment they were assigned. */
  rateCents: cents,
});

/** GET /api/shifts/:id, and each shift in a week. */
export const shiftSchema = z.object({
  id,
  siteId: id,
  startsAt: isoDateTime,
  endsAt: isoDateTime,
  breakStart: isoDateTime.nullable(),
  breakEnd: isoDateTime.nullable(),
  isOpen: z.boolean(),
  notes: z.string(),
  version: z.int().positive(),
  updatedAt: isoDateTime,
  /** Paid minutes: real time worked minus the break. */
  durationMinutes: z.int().nonnegative(),
  costCents: cents,
  assignees: z.array(assigneeSchema),
});

export const weekDaySchema = z.object({
  date: isoDate,
  minutes: z.int().nonnegative(),
  costCents: cents,
  overBudget: z.boolean(),
});

/** GET /api/weeks/:monday */
export const weekSchema = z.object({
  weekStart: isoDate,
  days: z.array(weekDaySchema).length(7),
  shifts: z.array(shiftSchema),
  totalCostCents: cents,
  budgetCents: cents,
  overBudget: z.boolean(),
});

/** GET /api/sites */
export const sitesSchema = z.array(siteSchema);

/** GET /api/budget/month?date= */
export const monthBudgetSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  spentCents: cents,
  budgetCents: cents,
  daysLeft: z.int().nonnegative(),
  overBudget: z.boolean(),
});

/** POST /api/shifts (201) and PUT /api/shifts/:id (200). Going over budget never blocks a save. */
export const saveShiftResponseSchema = z.object({
  shift: shiftSchema,
  overBudget: z.boolean(),
});

/* Requests */

const calendarDate = isoDate.refine((v) => isIsoDate(v), "Not a real date");

/** GET /api/weeks/:monday */
export const weekParamsSchema = z.object({
  monday: calendarDate.refine((v) => new Date(`${v}T00:00:00Z`).getUTCDay() === 1, "Weeks start on a Monday"),
});

/** GET /api/employees?q=&start=&end=&excludeShiftId= */
export const employeeSearchQuerySchema = z
  .object({
    q: z.string().trim().max(100).default(""),
    /** The shift's start and end, so people already busy then are flagged. */
    start: isoDateTime.optional(),
    end: isoDateTime.optional(),
    /** The shift being edited, left out of the check so it never conflicts with itself. */
    excludeShiftId: id.optional(),
  })
  .refine((v) => !v.start === !v.end, { message: "Send both start and end, or neither", path: ["end"] });

/** GET /api/budget/month?date= */
export const monthBudgetQuerySchema = z.object({ date: calendarDate });

/** POST /api/shifts: a repeated request with the same key returns the first result. */
export const IDEMPOTENCY_HEADER = "Idempotency-Key";
export const idempotencyKeySchema = z.string().min(1).max(200);

/* Errors */

export const errorCodeSchema = z.enum([
  "VALIDATION",
  "NOT_FOUND",
  "SCHEDULE_CONFLICT",
  "STALE_VERSION",
  "INTERNAL",
]);

export const apiErrorSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    /** VALIDATION: a message for each field that broke a rule. */
    fields: z.record(z.string(), z.string()).optional(),
    /** SCHEDULE_CONFLICT: the people who would be double-booked. */
    employeeIds: z.array(id).optional(),
  }),
});

export type Role = z.infer<typeof roleSchema>;
export type AssigneeStatus = z.infer<typeof assigneeStatusSchema>;
export type Site = z.infer<typeof siteSchema>;
export type Employee = z.infer<typeof employeeSchema>;
export type EmployeeSearchResult = z.infer<typeof employeeSearchResultSchema>;
export type Assignee = z.infer<typeof assigneeSchema>;
export type Shift = z.infer<typeof shiftSchema>;
export type WeekDay = z.infer<typeof weekDaySchema>;
export type Week = z.infer<typeof weekSchema>;
export type MonthBudget = z.infer<typeof monthBudgetSchema>;
export type SaveShiftResponse = z.infer<typeof saveShiftResponseSchema>;
export type EmployeeSearchQuery = z.input<typeof employeeSearchQuerySchema>;
export type ErrorCode = z.infer<typeof errorCodeSchema>;
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
