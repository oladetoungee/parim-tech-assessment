import { defineConfig } from "drizzle-kit";
import { getDbConfig } from "./src/db/config";

const config = getDbConfig();

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials:
    config.kind === "turso"
      ? { url: config.url, authToken: config.authToken }
      : { url: config.url },
});
