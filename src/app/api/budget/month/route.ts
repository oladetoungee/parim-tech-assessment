import { getMonthBudget } from "@/features/shifts/server/service";
import { monthBudgetQuerySchema } from "@/lib/schemas/api";
import { parse, route, searchParamsOf } from "@/lib/server/http";

/** The spend so far in the month that `date` falls in, against the monthly budget. */
export const GET = route(async (request) => {
  const { date } = parse(monthBudgetQuerySchema, searchParamsOf(request));
  return Response.json(await getMonthBudget(date));
});
