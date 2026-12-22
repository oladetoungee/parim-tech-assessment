import { describe, expect, it } from "vitest";
import { percentChange, roundedPercents } from "./percent";

describe("percent", () => {
  it("rounds to a total of 100", () => {
    expect(roundedPercents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(roundedPercents([50, 25, 25])).toEqual([50, 25, 25]);
    expect(roundedPercents([0, 0])).toEqual([0, 0]);
  });

  it("returns null instead of infinity when last month was empty", () => {
    expect(percentChange(100, 0)).toBeNull();
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
  });
});
