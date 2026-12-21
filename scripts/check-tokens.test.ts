import { describe, expect, it } from "vitest";

import { checkSource } from "./check-tokens.mjs";

const rulesFor = (text: string) => checkSource(text).map((p) => p.rule);

describe("design-system guard", () => {
  it("passes code that only uses tokens", () => {
    const text = `<div className="flex gap-4 bg-background p-4 text-muted-foreground md:w-1/2" />`;
    expect(checkSource(text)).toEqual([]);
  });

  it.each([
    ["raw hex colour", `const c = "#016fa8";`],
    ["raw colour function", `color: rgb(0 0 0 / 50%);`],
    ["Tailwind palette class", `<p className="text-zinc-600" />`],
    ["Tailwind palette class", `<p className="hover:bg-white" />`],
    ["arbitrary value", `<p className="p-[13px]" />`],
    ["arbitrary value", `<p className="md:w-[158px]" />`],
    ["arbitrary property", `<p className="[mask-type:luminance]" />`],
    ["pixel value", `padding: 13px;`],
    ["inline style", `<p style={{ padding: 13 }} />`],
  ])("fails on a %s", (rule, text) => {
    expect(rulesFor(text)).toContain(rule);
  });

  it("does not flag ordinary TypeScript", () => {
    const text = [
      `const first = items[0];`,
      `type Row = { [key: string]: number };`,
      `const id = "user-123";`,
      `const label = \`\${count} items\`;`,
    ].join("\n");
    expect(checkSource(text)).toEqual([]);
  });
});
