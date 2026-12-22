import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { CategoryKey } from "@/lib/schedule/types";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

export const teams = sqliteTable("teams", {
  id: id(),
  name: text("name").notNull().unique(),
});

export const employees = sqliteTable("employees", {
  id: id(),
  teamId: text("team_id")
    .notNull()
    .references(() => teams.id),
  name: text("name").notNull(),
  handle: text("handle").notNull().unique(),
  photoUrl: text("photo_url"),
  /** Null means no contract. */
  contractedHours: integer("contracted_hours"),
});

/* Dates are YYYY-MM-DD text, so text order is date order. */
export const entries = sqliteTable(
  "entries",
  {
    id: id(),
    employeeId: text("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    category: text("category").$type<CategoryKey>().notNull(),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    note: text("note"),
  },
  (table) => [
    index("entries_employee_start_idx").on(table.employeeId, table.startDate),
    check("entries_end_after_start", sql`${table.endDate} >= ${table.startDate}`),
  ],
);
