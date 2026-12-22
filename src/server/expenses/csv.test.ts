import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it.each([
    ["Weekly shop", "Weekly shop"],
    ["", ""],
    ["Fish, chips", '"Fish, chips"'],
    ['The "good" bakery', '"The ""good"" bakery"'],
    ["two\nlines", '"two\nlines"'],
    ["=SUM(A1:A9)", "'=SUM(A1:A9)"],
    ["+1 friend", "'+1 friend"],
    ["-5 discount", "'-5 discount"],
    ["@home", "'@home"],
    ["=HYPERLINK(\"x\",\"y\")", `"'=HYPERLINK(""x"",""y"")"`],
  ])("%j → %j", (input, expected) => {
    expect(csvCell(input)).toBe(expected);
  });
});

describe("toCsv", () => {
  const members = [{ id: "alex", name: "Alex" }];
  const row = { id: "1", date: "2026-12-05", category: "groceries" as const, version: 1, createdAt: 0, updatedAt: 0 };

  it.each([
    ["header only when there is nothing", [], "Date,Amount (EUR),Category,Paid by,Description\r\n"],
    [
      "amount in euros, member by name, null note as empty",
      [{ ...row, amountCents: 4860, memberId: "alex", description: null }],
      "Date,Amount (EUR),Category,Paid by,Description\r\n2026-12-05,48.60,groceries,Alex,\r\n",
    ],
    [
      "unknown member falls back to the id",
      [{ ...row, amountCents: 5, memberId: "kim", description: "Gum, mint" }],
      'Date,Amount (EUR),Category,Paid by,Description\r\n2026-12-05,0.05,groceries,kim,"Gum, mint"\r\n',
    ],
  ])("%s", (_name, expenses, expected) => {
    expect(toCsv(expenses, members)).toBe(expected);
  });
});
