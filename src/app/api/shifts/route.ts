import { saveShift } from "@/features/shifts/server/service";
import { IDEMPOTENCY_HEADER, idempotencyKeySchema } from "@/lib/schemas/api";
import { shiftFormSchema } from "@/lib/schemas/shift-form";
import { parse, readJson, route } from "@/lib/server/http";

/** Creates a shift. A repeated request with the same Idempotency-Key returns the first shift instead of a copy. */
export const POST = route(async (request) => {
  const header = request.headers.get(IDEMPOTENCY_HEADER);
  const idempotencyKey = header === null ? undefined : parse(idempotencyKeySchema, header);
  const values = parse(shiftFormSchema, await readJson(request));
  const { saved, replayed } = await saveShift({ kind: "create", values, idempotencyKey });
  return Response.json(saved, { status: replayed ? 200 : 201 });
});
