import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { CATEGORY_IDS, DESCRIPTION_MAX } from "../../lib/schemas/expense";
import { MAX_AMOUNT_CENTS } from "../../lib/money";

// Relative imports on purpose: drizzle-kit loads this file without the @/ alias.

export const members = sqliteTable("members", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
});

const categoryList = sql.raw(CATEGORY_IDS.map((c) => `'${c}'`).join(", "));

export const expenses = sqliteTable(
  "expenses",
  {
    // Made by the client when the form opens, so a retried create sends the same id.
    id: text("id").primaryKey(),
    amountCents: integer("amount_cents").notNull(),
    // A calendar day, "YYYY-MM-DD". Month filters are string ranges.
    date: text("date").notNull(),
    category: text("category", { enum: CATEGORY_IDS }).notNull(),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "restrict" }),
    description: text("description"),
    version: integer("version").notNull().default(1),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    // Ascending is fine: SQLite reads it backwards for ORDER BY date DESC, created_at DESC, id DESC.
    index("expenses_list_idx").on(t.date, t.createdAt, t.id),
    index("expenses_member_idx").on(t.memberId),
    check("expenses_amount_check", sql`${t.amountCents} > 0 AND ${t.amountCents} <= ${sql.raw(String(MAX_AMOUNT_CENTS))}`),
    check("expenses_date_check", sql`${t.date} GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'`),
    check("expenses_category_check", sql`${t.category} IN (${categoryList})`),
    check(
      "expenses_description_check",
      sql`${t.description} IS NULL OR (length(${t.description}) BETWEEN 1 AND ${sql.raw(String(DESCRIPTION_MAX))})`,
    ),
  ],
);

export type ExpenseRow = typeof expenses.$inferSelect;
export type MemberRow = typeof members.$inferSelect;
