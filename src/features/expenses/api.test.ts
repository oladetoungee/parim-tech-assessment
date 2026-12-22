import { describe, expect, it } from "vitest";
import { ApiError, shouldRetry } from "./api";

describe("shouldRetry", () => {
  it.each([
    ["network failure, first try", 0, new ApiError("offline", 0), true],
    ["server error, second try", 1, new ApiError("boom", 500), true],
    ["server error after 3 tries", 3, new ApiError("boom", 503), false],
    ["not found", 0, new ApiError("gone", 404, "not_found"), false],
    ["validation", 0, new ApiError("bad", 422, "invalid"), false],
    ["conflict", 0, new ApiError("stale", 409, "stale"), false],
    ["a response that didn't match the schema", 0, new Error("parse"), false],
  ])("%s → %s", (_name, failures, error, expected) => {
    expect(shouldRetry(failures, error)).toBe(expected);
  });
});
