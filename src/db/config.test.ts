import { describe, expect, it } from "vitest";
import { getDbConfig, LOCAL_DB_URL } from "./config";

const turso = {
  TURSO_DATABASE_URL: "libsql://example.turso.io",
  TURSO_AUTH_TOKEN: "token",
};

describe("getDbConfig", () => {
  it.each(["production", "preview"])("uses Turso when VERCEL_ENV is %s", (VERCEL_ENV) => {
    expect(getDbConfig({ VERCEL_ENV, ...turso })).toEqual({
      kind: "turso",
      url: turso.TURSO_DATABASE_URL,
      authToken: turso.TURSO_AUTH_TOKEN,
    });
  });

  it.each([undefined, "development"])("uses the local file when VERCEL_ENV is %s", (VERCEL_ENV) => {
    expect(getDbConfig({ VERCEL_ENV, ...turso })).toEqual({ kind: "local", url: LOCAL_DB_URL });
  });

  it("fails when Turso variables are missing on Vercel", () => {
    expect(() => getDbConfig({ VERCEL_ENV: "preview" })).toThrow(/TURSO_DATABASE_URL/);
  });
});
