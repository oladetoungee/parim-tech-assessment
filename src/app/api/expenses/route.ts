import type { NextRequest } from "next/server";
import { expenseInputSchema } from "@/lib/schemas/expense";
import { createExpense } from "@/server/expenses/commands";
import { parseListQuery } from "@/server/expenses/rules";
import { handler, parseBody, problem, writeResponse } from "@/server/http";
import { listExpensePage, listExpenses } from "@/server/queries/expenses";

/** `?page=1&pageSize=10` for the list (newest first), or `?month=2026-12` for every expense in a month. */
export const GET = handler(async (request: NextRequest) => {
  const query = parseListQuery(request.nextUrl.searchParams);
  if (query.mode === "invalid") return problem(422, "Validation failed", { fields: { [query.field]: [query.message] } });
  if (query.mode === "month") return Response.json(await listExpenses(query.month));
  return Response.json(await listExpensePage(query.page, query.pageSize));
});

/** Create with the client's id. A retry of the same create answers 201 with the stored row. */
export const POST = handler(async (request: NextRequest) => {
  const body = await parseBody(request, expenseInputSchema);
  if (!body.ok) return body.response;
  return writeResponse(await createExpense(body.data));
});
