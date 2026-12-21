import { describe, expect, it } from "vitest";
import { findViolations } from "./check-tokens.mjs";

const rules = (text) => findViolations(text).map((v) => v.rule);

describe("check-tokens", () => {
  it("passes token utilities", () => {
    expect(rules('<div className="bg-surface text-fg rounded-md p-4 md:w-1/2" />')).toEqual([]);
  });

  it("passes ordinary code", () => {
    expect(rules("const [a, b] = list; const x = items[0]; type T = string[];")).toEqual([]);
  });

  it.each([
    ["color: #fff;", "raw hex color"],
    ['fill="#1A2B3C"', "raw hex color"],
    ["background: rgb(0 0 0 / 0.5);", "raw color function"],
    ["color: oklch(0.5 0.1 250);", "raw color function"],
    ['className="w-[13px]"', "arbitrary value"],
    ['className="bg-[var(--brand)]"', "arbitrary value"],
    ['className="[mask-type:luminance]"', "arbitrary property or variant"],
    ['className="[&>p]:mt-2"', "arbitrary property or variant"],
  ])("flags %s", (text, rule) => {
    expect(rules(text)).toContain(rule);
  });
});
