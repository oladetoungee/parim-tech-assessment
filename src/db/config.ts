export type DatabaseConfig = { url: string; authToken?: string };

type Env = Record<string, string | undefined>;

export const LOCAL_DATABASE_URL = "file:local.db";

/**
 * Turso on Vercel production and preview, a local SQLite file everywhere else
 * (local development, CI). A Vercel deployment without Turso variables fails
 * loudly: it must never fall back to a file.
 */
export function resolveDatabaseConfig(env: Env): DatabaseConfig {
  if (env.TURSO_DATABASE_URL) {
    return { url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN };
  }
  if (env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview") {
    throw new Error(
      `TURSO_DATABASE_URL is not set for the Vercel ${env.VERCEL_ENV} environment.`,
    );
  }
  return { url: LOCAL_DATABASE_URL };
}
