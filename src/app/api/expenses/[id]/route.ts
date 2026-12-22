import type { NextRequest } from "next/server";
import { expenseInputSchema } from "@/lib/schemas/expense";
import { deleteExpense, updateExpense } from "@/server/expenses/commands";
import { handler, parseBody, problem, writeResponse } from "@/server/http";
import { getExpense } from "@/server/queries/expenses";

type Context = { params: Promise<{ id: string }> };

/** The latest saved version, used to reload the form after a conflict. */
export const GET = handler(async (_request: NextRequest, ctx: Context) => {
  const { id } = await ctx.params;
  const expense = await getExpense(id);
  return expense ? Response.json(expense) : problem(404, "This expense was deleted.", { code: "not_found" });
});

/** Replace with optimistic concurrency: the body carries the version the user edited. */
export const PUT = handler(async (request: NextRequest, ctx: Context) => {
  const { id } = await ctx.params;
  const body = await parseBody(request, expenseInputSchema);
  if (!body.ok) return body.response;
  const { version, ...input } = body.data;
  if (input.id !== id) return problem(422, "Validation failed", { fields: { id: ["Doesn't match the URL"] } });
  if (version === undefined) return problem(422, "Validation failed", { fields: { version: ["Required when updating"] } });
  return writeResponse(await updateExpense(id, { ...input, version }));
});

/** Idempotent: 204 whether or not the expense was still there. */
export const DELETE = handler(async (_request: NextRequest, ctx: Context) => {
  const { id } = await ctx.params;
  await deleteExpense(id);
  return new Response(null, { status: 204 });
});
