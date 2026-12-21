import { searchEmployees } from "@/features/shifts/server/service";
import { employeeSearchQuerySchema } from "@/lib/schemas/api";
import { parse, route, searchParamsOf } from "@/lib/server/http";

/** Employees whose name matches `q`, each flagged when they're already in a shift that overlaps `start`–`end`. */
export const GET = route(async (request) => {
  const query = parse(employeeSearchQuerySchema, searchParamsOf(request));
  return Response.json(await searchEmployees(query));
});
