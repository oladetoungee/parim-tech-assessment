import { describe, expect, it } from "vitest";
import { findViolations } from "./check-tokens.mjs";

const rules = (source: string, file = "src/app/page.tsx") =>
  findViolations(source, file).map((v: { rule: string; match: string }) => `${v.rule}: ${v.match}`);

describe("check-tokens", () => {
  it.each([
    `style={{ color: "#fff" }}`,
    `const c = '#1a2b3c80'`,
    `className="text-primary" style={{ background: "rgb(0 0 0)" }}`,
    `const c = "hsl(200 50% 50%)"`,
    `const c = "oklch(0.5 0.1 200)"`,
  ])("flags raw colours in code: %s", (source) => {
    expect(rules(source)).toHaveLength(1);
    expect(rules(source)[0]).toMatch(/^raw colour/);
  });

  it.each([
    `a { color: #fff; }`,
    `a { color:#000 }`,
    `a { border: 1px solid rgba(0, 0, 0, 0.1); }`,
  ])("flags raw colours in CSS: %s", (source) => {
    expect(rules(source, "src/app/x.css")[0]).toMatch(/^raw colour/);
  });

  it.each(["bg-white", "text-black", "border-transparent", "hover:bg-white/50", "dark:text-white"])(
    "flags Tailwind %s",
    (cls) => {
      expect(rules(`<div className="p-4 ${cls}" />`)).toEqual([`black, white or transparent: ${cls}`]);
    },
  );

  it.each(["w-[13px]", "bg-[#fff]", "grid-cols-[1fr_2fr]", "md:h-[50vh]", "bg-(--brand)", "[mask-type:luminance]"])(
    "flags arbitrary value %s",
    (cls) => {
      expect(rules(`<div className="${cls}" />`)).toContain(`arbitrary value: ${cls}`);
    },
  );

  it("flags @apply in CSS", () => {
    expect(rules(`.a { @apply bg-white p-4; }`, "src/app/x.css")).toEqual([
      "black, white or transparent: bg-white",
    ]);
  });

  it("flags @theme outside tokens.css", () => {
    expect(rules(`@theme { --color-x: var(--color-primary); }`, "src/app/x.css")).toEqual([
      "@theme outside tokens.css: @theme",
    ]);
  });

  it.each([
    `<a href="#add">Skip</a>`,
    `<a href="#fab">Skip</a>`,
    `<Link href="/shifts#bad" />`,
    `<a href="https://example.com/page#cafe">x</a>`,
    `<svg><rect fill="url(#bed)" /></svg>`,
    `document.querySelector("#face")`,
    `<label htmlFor="dad" id="dad" />`,
    `class A { #add = 1; m() { return this.#add } }`,
    `<div className="data-[state=open]:bg-primary aria-[sort=ascending]:text-muted" />`,
    `<div className="bg-primary text-primary-foreground whitespace-nowrap" />`,
    `const x: Record<string, number> = {}; const y = arr[i - 1];`,
    `// bg-white #fff is fine in a comment`,
  ])("does not flag links, IDs or tokens: %s", (source) => {
    expect(rules(source)).toEqual([]);
  });

  it("does not flag ID selectors in CSS", () => {
    expect(rules(`#add { color: var(--color-primary); } a:hover #bad .x { margin: 0 }`, "src/app/x.css")).toEqual(
      [],
    );
  });

  it("skips lines marked check-tokens-ignore", () => {
    expect(rules(`const c = "#fff"; // check-tokens-ignore`)).toEqual([]);
  });
});
