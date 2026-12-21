import { describe, expect, it } from "vitest";
import { LOCAL_DATABASE_URL, getDatabaseConfig } from "./env";

const turso = {
  TURSO_DATABASE_URL: "libsql://example.turso.io",
  TURSO_AUTH_TOKEN: "token",
};

describe("getDatabaseConfig", () => {
  it("uses the local file in development, even when Turso variables are present", () => {
    expect(getDatabaseConfig({ NODE_ENV: "development", ...turso })).toEqual({
      url: LOCAL_DATABASE_URL,
    });
  });

  it("uses Turso in production", () => {
    expect(getDatabaseConfig({ NODE_ENV: "production", ...turso })).toEqual({
      url: turso.TURSO_DATABASE_URL,
      authToken: turso.TURSO_AUTH_TOKEN,
    });
  });

  it("fails in production when the auth token is missing", () => {
    expect(() =>
      getDatabaseConfig({
        NODE_ENV: "production",
        TURSO_DATABASE_URL: turso.TURSO_DATABASE_URL,
      }),
    ).toThrow(/TURSO_AUTH_TOKEN/);
  });

  it("fails on Vercel when Turso is not configured", () => {
    expect(() => getDatabaseConfig({ NODE_ENV: "production", VERCEL: "1" })).toThrow(
      /required on Vercel/,
    );
  });

  it("falls back to the local file for a production build off Vercel", () => {
    expect(getDatabaseConfig({ NODE_ENV: "production" })).toEqual({
      url: LOCAL_DATABASE_URL,
    });
  });
});
