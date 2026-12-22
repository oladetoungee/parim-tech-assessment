import { describe, expect, it } from "vitest";
import { centsToAmountInput, formatEur, parseAmountToCents } from "./money";

describe("parseAmountToCents", () => {
  it.each([
    ["48.60", 4860],
    ["48,60", 4860],
    ["48,6", 4860],
    [" 12 ", 1200],
    ["0.01", 1],
    ["1000000", 100_000_000],
  ])("parses %j", (input, cents) => {
    expect(parseAmountToCents(input)).toBe(cents);
  });

  it.each(["", "abc", "-5", "10.005", "1.2.3", "1 000", "€10"])("rejects %j", (input) => {
    expect(parseAmountToCents(input)).toBeNull();
  });
});

describe("formatting", () => {
  it("formats cents as euros", () => {
    expect(formatEur(4860)).toBe("€48.60");
    expect(formatEur(123456)).toBe("€1,234.56");
  });

  it("turns cents back into form text", () => {
    expect(centsToAmountInput(4860)).toBe("48.60");
  });
});
