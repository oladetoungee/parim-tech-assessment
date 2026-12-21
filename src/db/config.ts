export type DbConfig =
  | { kind: "turso"; url: string; authToken: string }
  | { kind: "local"; url: string };

export const LOCAL_DB_URL = "file:local.db";

type Env = Record<string, string | undefined>;

/**
 * Turso on Vercel Production and Preview, the local SQLite file everywhere else.
 * The Turso variables only exist in those two Vercel environments, so a missing
 * value there is a misconfiguration and fails loudly.
 */
export function getDbConfig(env: Env = process.env): DbConfig {
  const vercelEnv = env.VERCEL_ENV;

  if (vercelEnv === "production" || vercelEnv === "preview") {
    const url = env.TURSO_DATABASE_URL;
    const authToken = env.TURSO_AUTH_TOKEN;
    if (!url || !authToken) {
      throw new Error(
        `TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must be set when VERCEL_ENV is ${vercelEnv}.`,
      );
    }
    return { kind: "turso", url, authToken };
  }

  return { kind: "local", url: LOCAL_DB_URL };
}
