import { z } from "zod";

/**
 * The shapes the API returns. The mock layer is checked against them now,
 * and the Route Handlers will use them in step 2. Money is in whole cents,
 * times are UTC ISO strings, calendar days are YYYY-MM-DD in Europe/London.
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
export type ErrorCode = z.infer<typeof errorCodeSchema>;
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
