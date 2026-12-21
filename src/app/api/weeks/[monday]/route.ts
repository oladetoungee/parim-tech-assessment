import { getWeek } from "@/features/shifts/server/service";
import { weekParamsSchema } from "@/lib/schemas/api";
import { parse, route } from "@/lib/server/http";

/** The week's shifts with assignees, each day's hours and cost, and the weekly budget. */
export const GET = route(async (_request, context: RouteContext<"/api/weeks/[monday]">) => {
  const { monday } = parse(weekParamsSchema, await context.params);
  return Response.json(await getWeek(monday));
});
