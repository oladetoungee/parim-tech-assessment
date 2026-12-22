import { deleteEntry, parseEntry, respond, updateEntry } from "@/lib/schedule/server";

export function PATCH(request: Request, ctx: RouteContext<"/api/entries/[id]">) {
  return respond(async () => {
    const { id } = await ctx.params;
    return Response.json(await updateEntry(id, await parseEntry(request)));
  });
}

export function DELETE(_request: Request, ctx: RouteContext<"/api/entries/[id]">) {
  return respond(async () => {
    const { id } = await ctx.params;
    await deleteEntry(id);
    return new Response(null, { status: 204 });
  });
}
