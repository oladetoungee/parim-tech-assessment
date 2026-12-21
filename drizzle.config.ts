import { defineConfig } from "drizzle-kit";
import { resolveDatabaseConfig } from "./src/db/config";

export default defineConfig({
  dialect: "turso",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: resolveDatabaseConfig(process.env),
});
