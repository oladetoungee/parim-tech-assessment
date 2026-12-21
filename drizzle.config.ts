import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { getDatabaseConfig } from "./src/lib/env";

loadEnvConfig(process.cwd());

// Local file by default. Run with NODE_ENV=production to target Turso.
const { url, authToken } = getDatabaseConfig();

export default defineConfig({
  dialect: "turso",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url, authToken },
});
