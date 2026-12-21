import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  VERCEL: z.string().optional(),
  TURSO_DATABASE_URL: z.string().min(1).optional(),
  TURSO_AUTH_TOKEN: z.string().min(1).optional(),
});

export const LOCAL_DATABASE_URL = "file:local.db";

export type DatabaseConfig = { url: string; authToken?: string };

type EnvSource = Record<string, string | undefined>;

/**
 * Production reads Turso from TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.
 * Everything else (dev, tests, a production build off Vercel such as CI) uses a local file.
 */
export function getDatabaseConfig(source: EnvSource = process.env): DatabaseConfig {
  const env = schema.parse(source);

  if (env.NODE_ENV !== "production") return { url: LOCAL_DATABASE_URL };

  if (env.TURSO_DATABASE_URL) {
    if (!env.TURSO_AUTH_TOKEN) {
      throw new Error("TURSO_AUTH_TOKEN is required when TURSO_DATABASE_URL is set.");
    }
    return { url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN };
  }

  if (env.VERCEL) {
    throw new Error("TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required on Vercel.");
  }

  return { url: LOCAL_DATABASE_URL };
}
