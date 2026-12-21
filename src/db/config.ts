// Turso on Vercel production and preview, a local SQLite file everywhere else.
export function dbConfig(env: Record<string, string | undefined> = process.env) {
  if (env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview") {
    const url = env.TURSO_DATABASE_URL;
    if (!url) throw new Error("TURSO_DATABASE_URL is not set");
    return { url, authToken: env.TURSO_AUTH_TOKEN };
  }
  return { url: "file:local.db" };
}
