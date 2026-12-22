import { describe, expect, it } from "vitest";
import { dbConfig } from "./config";

const turso = { TURSO_DATABASE_URL: "libsql://db.turso.io", TURSO_AUTH_TOKEN: "t" };

describe("dbConfig", () => {
  it.each(["production", "preview"])("uses Turso on Vercel %s", (VERCEL_ENV) => {
    expect(dbConfig({ VERCEL_ENV, ...turso })).toEqual({
      url: "libsql://db.turso.io",
      authToken: "t",
    });
  });

  it("uses a local file anywhere else", () => {
    expect(dbConfig({ VERCEL_ENV: "development", ...turso })).toEqual({ url: "file:local.db" });
    expect(dbConfig({})).toEqual({ url: "file:local.db" });
  });

  it("lets DATABASE_URL pick another local file", () => {
    expect(dbConfig({ DATABASE_URL: "file:e2e.db" })).toEqual({ url: "file:e2e.db" });
  });
});
