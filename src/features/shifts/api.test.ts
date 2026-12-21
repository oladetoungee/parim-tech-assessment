import { afterEach, describe, expect, it, vi } from "vitest";
import { isApiError } from "@/lib/api-error";
import { emptyShiftForm } from "@/lib/schemas/shift-form";
import { shiftsApi } from "./api";

function respond(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

afterEach(() => vi.unstubAllGlobals());

describe("shiftsApi", () => {
  it("sends the Idempotency-Key with a new shift", async () => {
    const fetch = respond(500, { error: { code: "INTERNAL", message: "Down" } });
    vi.stubGlobal("fetch", fetch);
    await shiftsApi.createShift(emptyShiftForm, "key-1").catch(() => {});
    const init = (fetch.mock.calls[0] as unknown[])[1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ "Idempotency-Key": "key-1" });
  });

  it("leaves empty search params out of the query", async () => {
    const fetch = respond(200, []);
    vi.stubGlobal("fetch", fetch);
    await shiftsApi.searchEmployees({ q: "kat", start: undefined, excludeShiftId: "shift-1" });
    expect((fetch.mock.calls[0] as unknown[])[0]).toBe("/api/employees?q=kat&excludeShiftId=shift-1");
  });

  it("throws the server's error body as an ApiError", async () => {
    vi.stubGlobal("fetch", respond(409, { error: { code: "SCHEDULE_CONFLICT", message: "Busy", employeeIds: ["emp-1"] } }));
    const error = await shiftsApi.updateShift("shift-1", emptyShiftForm).catch((e: unknown) => e);
    expect(isApiError(error, "SCHEDULE_CONFLICT") && error.status === 409 && error.body.error.employeeIds).toEqual(["emp-1"]);
  });

  it("turns an unexpected answer into an INTERNAL error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 502 })));
    const error = await shiftsApi.getSites().catch((e: unknown) => e);
    expect(isApiError(error, "INTERNAL")).toBe(true);
  });
});
