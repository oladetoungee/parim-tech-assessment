import { describe, expect, it } from "vitest";
import { expenseFormSchema, expenseInputSchema } from "./expense";

const valid = { amount: "48,60", date: "2026-12-05", category: "groceries", memberId: "alex", description: "  " };

describe("expense schemas", () => {
  it("turns form text into the API shape", () => {
    const parsed = expenseInputSchema.parse({ ...valid, id: "3f1c2a7e-7c1b-4a8e-9a55-0d3b7f3f2a11" });
    expect(parsed).toMatchObject({ amountCents: 4860, description: null, category: "groceries" });
  });

  it.each([
    ["0", "Amount must be more than €0"],
    ["10.005", "Use a number with up to 2 decimals, like 48.60"],
    ["1000000.01", "Amount can't be more than €1,000,000"],
    ["", "Enter an amount"],
  ])("rejects amount %j", (amount, message) => {
    const result = expenseFormSchema.safeParse({ ...valid, amount });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(message);
  });

  it("rejects impossible dates and unknown categories", () => {
    expect(expenseFormSchema.safeParse({ ...valid, date: "2026-02-30" }).success).toBe(false);
    expect(expenseFormSchema.safeParse({ ...valid, category: "pets" }).success).toBe(false);
  });
});

describe("expenseInputSchema (the API body)", () => {
  const id = "3f1c2a7e-7c1b-4a8e-9a55-0d3b7f3f2a11";
  it.each([
    ["a create", { ...valid, id }, true, "description"],
    ["an update with its version", { ...valid, id, version: 3 }, true, "version"],
    ["save anyway after a duplicate warning", { ...valid, id, allowDuplicate: true }, true, "allowDuplicate"],
    ["missing id", valid, false, "id"],
    ["id that isn't a UUID", { ...valid, id: "abc" }, false, "id"],
    ["version 0", { ...valid, id, version: 0 }, false, "version"],
    ["fractional version", { ...valid, id, version: 1.5 }, false, "version"],
    ["unknown member is left to the server", { ...valid, id, memberId: "kim" }, true, "memberId"],
    ["empty member", { ...valid, id, memberId: "" }, false, "memberId"],
    ["amount sent as a number", { ...valid, id, amount: 48.6 }, false, "amount"],
  ])("%s", (_name, body, ok, field) => {
    const result = expenseInputSchema.safeParse(body);
    expect(result.success).toBe(ok);
    if (!ok) expect(result.error?.issues.map((i) => i.path.join("."))).toContain(field);
    else expect(result.data).toHaveProperty(field);
  });
});
