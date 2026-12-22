import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { env } from "@/server/env";
import * as schema from "./schema";

// Turso on Vercel, a local SQLite file everywhere else.
const client = createClient({
  url: env.TURSO_DATABASE_URL ?? "file:local.db",
  ...(env.TURSO_AUTH_TOKEN ? { authToken: env.TURSO_AUTH_TOKEN } : {}),
});

export const db = drizzle(client, { schema });
