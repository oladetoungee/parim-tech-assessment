import { describe, expect, it } from "vitest";
import { clampPage, pageBounds, pageWindow, parsePageSize } from "./pagination";

describe("pagination", () => {
  it("clamps pages into range", () => {
    expect(clampPage(0, 42, 10)).toBe(1);
    expect(clampPage(Number.NaN, 42, 10)).toBe(1);
    expect(clampPage(9, 42, 10)).toBe(5);
    expect(clampPage(3, 0, 10)).toBe(1);
  });

  it("falls back to the default page size", () => {
    expect(parsePageSize("20")).toBe(20);
    expect(parsePageSize("13")).toBe(10);
    expect(parsePageSize(null)).toBe(10);
  });

  it("shows a window of page numbers", () => {
    expect(pageWindow(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(6, 12)).toEqual([1, "gap", 5, 6, 7, "gap", 12]);
    expect(pageWindow(1, 12)).toEqual([1, 2, "gap", 12]);
  });

  it("reports the visible range", () => {
    expect(pageBounds(1, 10, 42)).toEqual({ from: 1, to: 10 });
    expect(pageBounds(5, 10, 42)).toEqual({ from: 41, to: 42 });
    expect(pageBounds(1, 10, 0)).toEqual({ from: 0, to: 0 });
  });
});
