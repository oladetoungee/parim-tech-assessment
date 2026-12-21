import { describe, expect, it } from "vitest";
import { findViolations } from "./check-tokens.mjs";

const rules = (source: string, file?: string) =>
  findViolations(source, file).map((v: { rule: string }) => v.rule);

describe("check-tokens", () => {
  it.each([
    ['<div className="bg-zinc-50" />', "Tailwind palette colour"],
    ['<div className="text-black" />', "black, white or transparent"],
    ['<div className="bg-white/50" />', "black, white or transparent"],
    ['<div className="border-transparent" />', "black, white or transparent"],
    ['<div className="w-[100px]" />', "arbitrary value"],
    ['<div className="[mask-type:alpha]" />', "arbitrary value"],
    ['const c = "#fff";', "raw hex colour"],
    ['<div style={{ color: "rgb(0 0 0)" }} />', "raw colour function"],
    ['<div style={{ color: "white" }} />', "black, white or transparent"],
  ])("flags %s", (source, rule) => {
    expect(rules(source)).toContain(rule);
  });

  it.each([
    ["a { color: #abc; }", "raw hex colour"],
    ["a { color: oklch(0.5 0 0); }", "raw colour function"],
    ["a { background: transparent; }", "black, white or transparent"],
    [":root { --brand: red; }", "token outside token.css"],
  ])("flags %s in CSS", (source, rule) => {
    expect(rules(source, "a.css")).toContain(rule);
  });

  it.each([
    '<a href="#add">Skip</a>',
    '<a href="https://example.com/#fade">Docs</a>',
    '<section id="cafe" />',
    '<label htmlFor="bad" />',
    '<svg><path fill="url(#beef)" /></svg>',
    "#cafe { display: block; }",
    "a:hover #bad { display: block; }",
    "// see https://github.com/org/repo/issues/123 and #abc",
    '<div className="bg-background text-foreground data-[state=open]:flex" />',
    '<div className="whitespace-nowrap" />',
  ])("does not flag %s", (source) => {
    expect(findViolations(source, source.includes("{ display") ? "a.css" : "a.tsx")).toEqual([]);
  });
});
