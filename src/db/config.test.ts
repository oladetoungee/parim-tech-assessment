import { describe, expect, it } from "vitest";
import { LOCAL_DATABASE_URL, resolveDatabaseConfig } from "./config";

describe("resolveDatabaseConfig", () => {
  it("uses a local file when no Turso variables are set", () => {
    expect(resolveDatabaseConfig({})).toEqual({ url: LOCAL_DATABASE_URL });
  });

  it("uses Turso when the variables are set", () => {
    expect(
      resolveDatabaseConfig({
        TURSO_DATABASE_URL: "libsql://example.turso.io",
        TURSO_AUTH_TOKEN: "token",
      }),
    ).toEqual({ url: "libsql://example.turso.io", authToken: "token" });
  });

  it.each(["production", "preview"])(
    "refuses to fall back to a file on Vercel %s",
    (VERCEL_ENV) => {
      expect(() => resolveDatabaseConfig({ VERCEL_ENV })).toThrow(
        /TURSO_DATABASE_URL/,
      );
    },
  );
});
