/**
 * Upserts the two members and ~4 months of demo expenses. Safe to run again: ids are fixed.
 * Run with: pnpm db:seed (the local SQLite file unless TURSO_DATABASE_URL is set).
 */
import { createClient } from "@libsql/client";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { expenses, members } from "../src/server/db/schema";
import { buildFixtures, MEMBERS } from "../src/server/db/seed-data";

const client = createClient({
  url: process.env.TURSO_DATABASE_URL ?? "file:local.db",
  ...(process.env.TURSO_AUTH_TOKEN ? { authToken: process.env.TURSO_AUTH_TOKEN } : {}),
});
const db = drizzle(client);
const rows = buildFixtures();

const excluded = (column: string) => sql.raw(`excluded.${column}`);

await db.batch([
  db.insert(members).values(MEMBERS).onConflictDoUpdate({ target: members.id, set: { name: excluded("name") } }),
  db
    .insert(expenses)
    .values(rows)
    .onConflictDoUpdate({
      target: expenses.id,
      set: {
        amountCents: excluded("amount_cents"),
        date: excluded("date"),
        category: excluded("category"),
        memberId: excluded("member_id"),
        description: excluded("description"),
        version: excluded("version"),
        createdAt: excluded("created_at"),
        updatedAt: excluded("updated_at"),
      },
    }),
]);

console.log(`Seeded ${MEMBERS.length} members and ${rows.length} expenses.`);
client.close();
