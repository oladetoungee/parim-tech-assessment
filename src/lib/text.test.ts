import { describe, expect, it } from "vitest";
import { countCharacters } from "./text";

describe("countCharacters", () => {
  it("counts plain text", () => {
    expect(countCharacters("Contact Kat")).toBe(11);
    expect(countCharacters("")).toBe(0);
  });

  it("counts an emoji as one character", () => {
    expect(countCharacters("👍")).toBe(1);
    expect(countCharacters("👨‍👩‍👧")).toBe(1);
    expect(countCharacters("ok 🇬🇧")).toBe(4);
  });
});
