import type { NextRequest } from "next/server";
import { isIsoMonth } from "@/lib/dates";
import { handler, problem } from "@/server/http";
import { getDashboard } from "@/server/queries/expenses";

/** Totals for `?month=2026-12`: by category, by member, the previous month and a 6-month trend. */
export const GET = handler(async (request: NextRequest) => {
  const month = request.nextUrl.searchParams.get("month");
  if (!isIsoMonth(month)) return problem(422, "Validation failed", { fields: { month: ["Use YYYY-MM"] } });
  return Response.json(await getDashboard(month));
});
