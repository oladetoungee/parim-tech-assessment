import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseBody } from "./http";

const schema = z.object({ name: z.string().min(1, "Name is required"), seats: z.number().int().positive() });

function post(body: string) {
  return new Request("http://test.local", { method: "POST", body, headers: { "content-type": "application/json" } });
}

describe("parseBody", () => {
  it("returns typed data when the body matches the schema", async () => {
    const result = await parseBody(post(JSON.stringify({ name: "Ada", seats: 2 })), schema);
    expect(result).toEqual({ ok: true, data: { name: "Ada", seats: 2 } });
  });

  it("returns 422 with errors keyed by field", async () => {
    const result = await parseBody(post(JSON.stringify({ name: "", seats: 0 })), schema);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.response.status).toBe(422);
    const body = await result.response.json();
    expect(body.fields.name).toEqual(["Name is required"]);
    expect(body.fields.seats).toHaveLength(1);
  });

  it("returns 400 when the body is not JSON", async () => {
    const result = await parseBody(post("not json"), schema);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(400);
  });
});
