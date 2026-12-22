import { z } from "zod";

export type FieldErrors = Record<string, string[]>;

type Parsed<T> = { ok: true; data: T } | { ok: false; response: Response };

/**
 * Validates a JSON body with the same Zod schema the form uses through zodResolver,
 * so the form and the API cannot drift apart. Errors come back keyed by field path.
 */
export async function parseBody<S extends z.ZodType>(request: Request, schema: S): Promise<Parsed<z.output<S>>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: Response.json({ error: "Body must be valid JSON" }, { status: 400 }) };
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    return {
      ok: false,
      response: Response.json({ error: "Validation failed", fields: fieldErrors(result.error) }, { status: 422 }),
    };
  }
  return { ok: true, data: result.data };
}

export function fieldErrors(error: z.ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    (fields[key] ??= []).push(issue.message);
  }
  return fields;
}
