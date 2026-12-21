import { getShift, saveShift } from "@/features/shifts/server/service";
import { shiftFormSchema } from "@/lib/schemas/shift-form";
import { parse, readJson, route } from "@/lib/server/http";

type Context = RouteContext<"/api/shifts/[id]">;

/** One shift, for the drawer. */
export const GET = route(async (_request, context: Context) => {
  const { id } = await context.params;
  return Response.json(await getShift(id));
});

/** Updates a shift. The body carries the `version` it was opened at, so a save over someone else's edit is refused. */
export const PUT = route(async (request, context: Context) => {
  const { id } = await context.params;
  const values = parse(shiftFormSchema, await readJson(request));
  const { saved } = await saveShift({ kind: "update", id, values });
  return Response.json(saved);
});
