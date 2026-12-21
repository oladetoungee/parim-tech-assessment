import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "@/db/schema";

/**
 * A fresh SQLite file with every migration applied, seed included, standing in
 * for `@/db/client` in tests: `vi.mock("@/db/client", () => createTestDb())`.
 * A file rather than `:memory:`, because libsql opens a new connection after a
 * transaction, and an in-memory database would be empty there.
 */
export async function createTestDb() {
  const dir = mkdtempSync(path.join(tmpdir(), "coral-test-"));
  const client = createClient({ url: `file:${path.join(dir, "test.db")}` });
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.resolve(__dirname, "../../drizzle") });
  return { db, dbKind: "local" as const };
}
