import { describe, expect, it } from "vitest";
import { decideCreate, decideUpdate, findDuplicate, monthRange, needsDuplicateCheck, parseListQuery, sameContent, servePage } from "./rules";

const base = { amountCents: 4860, date: "2026-12-05", category: "groceries" as const, memberId: "alex", description: "Weekly shop" };

describe("sameContent", () => {
  it.each([
    ["identical", base, true],
    ["note removed", { ...base, description: null }, false],
    ["different amount", { ...base, amountCents: 4861 }, false],
    ["different day", { ...base, date: "2026-12-06" }, false],
    ["different category", { ...base, category: "dining" as const }, false],
    ["different payer", { ...base, memberId: "sam" }, false],
    ["different note", { ...base, description: "Bakery" }, false],
  ])("%s", (_name, other, expected) => {
    expect(sameContent(base, other)).toBe(expected);
  });
});

describe("decideCreate", () => {
  it.each([
    ["new id", undefined, base, "insert"],
    ["retry with the same payload", base, base, "replay"],
    ["same id, different payload", base, { ...base, amountCents: 100 }, "id-taken"],
  ] as const)("%s → %s", (_name, existing, input, expected) => {
    expect(decideCreate(existing, input)).toBe(expected);
  });
});

describe("decideUpdate", () => {
  const changed = { ...base, amountCents: 5000 };
  it.each([
    ["row is gone", undefined, { ...changed, version: 1 }, "not-found"],
    ["editing the latest version", { ...base, version: 3 }, { ...changed, version: 3 }, "update"],
    ["partner saved in between", { ...base, version: 4 }, { ...changed, version: 3 }, "stale"],
    ["our own update, retried", { ...changed, version: 4 }, { ...changed, version: 3 }, "replay"],
    ["two versions ahead with our content is still stale", { ...changed, version: 5 }, { ...changed, version: 3 }, "stale"],
    ["client sends a version from the future", { ...base, version: 2 }, { ...changed, version: 7 }, "stale"],
  ] as const)("%s → %s", (_name, current, input, expected) => {
    expect(decideUpdate(current, input)).toBe(expected);
  });
});

describe("findDuplicate", () => {
  const saved = { id: "a", ...base };
  it.each([
    ["same day, payer, amount and category", [saved], { id: "new", ...base }, "a"],
    ["a different note is still a duplicate", [saved], { id: "new", ...base, description: "weekly shop" }, "a"],
    ["the expense itself is not its own duplicate", [saved], { id: "a", ...base }, undefined],
    ["different amount", [saved], { id: "new", ...base, amountCents: 4870 }, undefined],
    ["different category", [saved], { id: "new", ...base, category: "dining" as const }, undefined],
    ["different payer", [saved], { id: "new", ...base, memberId: "sam" }, undefined],
    ["different day", [saved], { id: "new", ...base, date: "2026-12-04" }, undefined],
    ["nothing saved that day", [], { id: "new", ...base }, undefined],
  ])("%s", (_name, candidates, input, expectedId) => {
    expect(findDuplicate(candidates, input)?.id).toBe(expectedId);
  });
});

describe("needsDuplicateCheck", () => {
  it.each([
    ["create", undefined, base, true],
    ["update that only changes the note", base, { ...base, description: "Bakery" }, false],
    ["update with nothing changed", base, base, false],
    ["update that changes the amount", base, { ...base, amountCents: 1 }, true],
    ["update that moves the day", base, { ...base, date: "2026-12-06" }, true],
    ["update that changes the payer", base, { ...base, memberId: "sam" }, true],
    ["update that changes the category", base, { ...base, category: "dining" as const }, true],
  ])("%s → %s", (_name, current, input, expected) => {
    expect(needsDuplicateCheck(current, input)).toBe(expected);
  });
});

describe("monthRange", () => {
  it.each([
    ["2026-12", 1, { from: "2026-12-01", to: "2027-01-01" }],
    ["2026-02", 1, { from: "2026-02-01", to: "2026-03-01" }],
    ["2026-07", 6, { from: "2026-07-01", to: "2027-01-01" }],
  ])("%s for %i month(s)", (month, months, expected) => {
    expect(monthRange(month, months)).toEqual(expected);
  });
});

describe("parseListQuery", () => {
  it.each([
    ["", { mode: "page", page: 1, pageSize: 10 }],
    ["page=3&pageSize=20", { mode: "page", page: 3, pageSize: 20 }],
    ["page=2.7", { mode: "page", page: 2, pageSize: 10 }],
    ["page=0", { mode: "page", page: 1, pageSize: 10 }],
    ["page=-4", { mode: "page", page: 1, pageSize: 10 }],
    ["page=abc&pageSize=13", { mode: "page", page: 1, pageSize: 10 }],
    ["month=2026-12", { mode: "month", month: "2026-12" }],
    ["month=2026-12&page=4", { mode: "month", month: "2026-12" }],
    ["month=2026-13", { mode: "invalid", field: "month", message: "Use YYYY-MM" }],
    ["month=", { mode: "invalid", field: "month", message: "Use YYYY-MM" }],
  ])("?%s", (query, expected) => {
    expect(parseListQuery(new URLSearchParams(query))).toEqual(expected);
  });
});

describe("servePage", () => {
  it.each([
    [1, 42, 10, { page: 1, offset: 0 }],
    [3, 42, 10, { page: 3, offset: 20 }],
    [9, 42, 10, { page: 5, offset: 40 }],
    [2, 40, 20, { page: 2, offset: 20 }],
    [5, 0, 10, { page: 1, offset: 0 }],
  ])("page %i of %i rows at %i per page", (page, total, pageSize, expected) => {
    expect(servePage(page, total, pageSize)).toEqual(expected);
  });
});
