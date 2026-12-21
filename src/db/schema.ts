// Drizzle tables. Run `pnpm db:generate` after changing this file.
import { relations, sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Times are UTC instants stored as milliseconds. Money is whole cents. */

export const ROLES = ["Waiter", "Waitress", "Bartender", "Chef"] as const;
export const ASSIGNEE_STATUSES = ["pending", "confirmed"] as const;
export const BUDGET_PERIODS = ["week", "month"] as const;

export const sites = sqliteTable("sites", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address").notNull(),
});

export const employees = sqliteTable(
  "employees",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    role: text("role", { enum: ROLES }).notNull(),
    hourlyRateCents: integer("hourly_rate_cents").notNull(),
    avatarUrl: text("avatar_url"),
  },
  (t) => [
    check("employees_role", sql`${t.role} in ('Waiter', 'Waitress', 'Bartender', 'Chef')`),
    check("employees_rate", sql`${t.hourlyRateCents} >= 0`),
  ],
);

export const shifts = sqliteTable(
  "shifts",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id),
    startsAt: integer("starts_at", { mode: "timestamp_ms" }).notNull(),
    endsAt: integer("ends_at", { mode: "timestamp_ms" }).notNull(),
    breakStart: integer("break_start", { mode: "timestamp_ms" }),
    breakEnd: integer("break_end", { mode: "timestamp_ms" }),
    isOpen: integer("is_open", { mode: "boolean" }).notNull().default(false),
    notes: text("notes").notNull().default(""),
    version: integer("version").notNull().default(1),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    /** The Idempotency-Key a new shift was created with, so a repeated request returns it instead of a copy. */
    idempotencyKey: text("idempotency_key").unique(),
  },
  (t) => [
    index("shifts_starts_at").on(t.startsAt),
    check("shifts_end_after_start", sql`${t.endsAt} > ${t.startsAt}`),
    check("shifts_max_16h", sql`${t.endsAt} - ${t.startsAt} <= 57600000`),
    check("shifts_break_both_or_neither", sql`(${t.breakStart} is null) = (${t.breakEnd} is null)`),
    check(
      "shifts_break_inside",
      sql`${t.breakStart} is null or (${t.breakStart} >= ${t.startsAt} and ${t.breakEnd} > ${t.breakStart} and ${t.breakEnd} <= ${t.endsAt})`,
    ),
    check("shifts_version", sql`${t.version} >= 1`),
  ],
);

export const shiftAssignees = sqliteTable(
  "shift_assignees",
  {
    shiftId: text("shift_id")
      .notNull()
      .references(() => shifts.id, { onDelete: "cascade" }),
    employeeId: text("employee_id")
      .notNull()
      .references(() => employees.id),
    status: text("status", { enum: ASSIGNEE_STATUSES }).notNull().default("pending"),
    /** The employee's rate when they were assigned, so a later raise doesn't rewrite past costs. */
    rateCents: integer("rate_cents").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.shiftId, t.employeeId] }),
    index("shift_assignees_employee").on(t.employeeId),
    check("shift_assignees_status", sql`${t.status} in ('pending', 'confirmed')`),
    check("shift_assignees_rate", sql`${t.rateCents} >= 0`),
  ],
);

export const budgets = sqliteTable(
  "budgets",
  {
    period: text("period", { enum: BUDGET_PERIODS }).primaryKey(),
    amountCents: integer("amount_cents").notNull(),
  },
  (t) => [
    check("budgets_period", sql`${t.period} in ('week', 'month')`),
    check("budgets_amount", sql`${t.amountCents} >= 0`),
  ],
);

export const shiftsRelations = relations(shifts, ({ many }) => ({
  assignees: many(shiftAssignees),
}));

export const shiftAssigneesRelations = relations(shiftAssignees, ({ one }) => ({
  shift: one(shifts, { fields: [shiftAssignees.shiftId], references: [shifts.id] }),
  employee: one(employees, { fields: [shiftAssignees.employeeId], references: [employees.id] }),
}));
