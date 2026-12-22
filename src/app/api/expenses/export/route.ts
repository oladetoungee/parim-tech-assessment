import type { NextRequest } from "next/server";
import { isIsoMonth } from "@/lib/dates";
import { toCsv } from "@/server/expenses/csv";
import { handler, problem } from "@/server/http";
import { listExpenses, listMembers } from "@/server/queries/expenses";

/** CSV download of one month (`?month=2026-12`) or of everything. */
export const GET = handler(async (request: NextRequest) => {
  const month = request.nextUrl.searchParams.get("month");
  if (month !== null && !isIsoMonth(month)) return problem(422, "Validation failed", { fields: { month: ["Use YYYY-MM"] } });

  const [expenses, members] = await Promise.all([listExpenses(month), listMembers()]);
  // The byte-order mark tells Excel the file is UTF-8, so "€" and accented notes don't come out garbled.
  return new Response(`\uFEFF${toCsv(expenses, members)}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="expenses-${month ?? "all"}.csv"`,
    },
  });
});
