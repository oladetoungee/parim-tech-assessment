import { centsToAmountInput } from "@/lib/money";
import type { Expense, Member } from "@/lib/schemas/expense";

export const CSV_HEADER = ["Date", "Amount (EUR)", "Category", "Paid by", "Description"] as const;

/**
 * One CSV cell. Quotes when needed, and defuses text that a spreadsheet would run as a formula
 * (a note starting with =, +, -, @ or a tab/CR), since descriptions are free text.
 */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(expenses: Expense[], members: Member[]): string {
  const name = new Map(members.map((m) => [m.id, m.name]));
  const rows = expenses.map((e) => [
    e.date,
    centsToAmountInput(e.amountCents),
    e.category,
    name.get(e.memberId) ?? e.memberId,
    e.description ?? "",
  ]);
  return [CSV_HEADER, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
