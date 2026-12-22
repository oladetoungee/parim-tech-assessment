import { describe, expect, it } from "vitest";
import { findViolations } from "./check-tokens";

const tsx = (source: string) => findViolations("src/x.tsx", source).map((v) => v.match);
const css = (source: string) => findViolations("src/x.css", source).map((v) => v.match);

describe("check-tokens", () => {
  it("passes token utilities", () => {
    expect(tsx(`<div className="bg-surface text-fg-muted border-border rounded-md shadow-sm p-4" />`)).toEqual([]);
  });

  it("flags raw colors", () => {
    expect(tsx(`const a = "#fff"; const b = "#1a2b3c"; const c = "rgb(0 0 0)"; const d = "oklch(50% 0 0)";`)).toEqual([
      "#fff",
      "#1a2b3c",
      "rgb(",
      "oklch(",
    ]);
    expect(css(`.a { color: #ff0000; background: hsl(0 0% 0%); }`)).toEqual(["#ff0000", "hsl("]);
  });

  it("flags black, white and transparent", () => {
    expect(tsx(`<p className="bg-black text-white/50 border-transparent whitespace-nowrap" />`)).toEqual([
      "bg-black",
      "text-white/50",
      "border-transparent",
    ]);
    expect(tsx(`const style = { color: "white" };`)).toEqual([`"white"`]);
    expect(css(`.a { background: transparent; } .white { display: block; }`)).toEqual(["transparent"]);
  });

  it("flags Tailwind's default palette", () => {
    expect(tsx(`<p className="text-zinc-600 hover:bg-blue-500" />`)).toEqual(["text-zinc-600", "bg-blue-500"]);
  });

  it("flags arbitrary values and properties", () => {
    expect(tsx(`<p className="w-[100px] bg-(--brand) [mask-type:luminance] text-fg/[.5]" />`)).toEqual([
      "w-[100px]",
      "bg-(--brand)",
      "[mask-type:luminance]",
      "text-fg/[.5]",
    ]);
  });

  it("allows arbitrary variants used with Radix data attributes", () => {
    expect(tsx(`<p className="data-[state=open]:bg-surface aria-[invalid=true]:border-danger" />`)).toEqual([]);
    expect(tsx(`<p className="group-data-[orientation=vertical]/tabs:h-9 peer-data-[size=sm]/field:hidden" />`)).toEqual([]);
  });

  it("does not flag ids or links", () => {
    expect(tsx(`<a href="#add">Add</a><section id="#bad" /><a href="https://x.dev/#fade">x</a>`)).toEqual([]);
    expect(tsx(`document.querySelector("#face"); router.push({ href: "#cafe" });`)).toEqual([]);
    expect(css(`#add { display: block; } .x { background: url("/a.svg#fff"); }`)).toEqual([]);
  });

  it("ignores comments", () => {
    expect(tsx(`// was #fff before\n/* bg-black */ const a = 1;`)).toEqual([]);
  });

  it("reports line and column", () => {
    expect(findViolations("src/x.tsx", `const a = 1;\n<p className="bg-black" />`)[0]).toMatchObject({ line: 2, column: 15 });
  });
});
