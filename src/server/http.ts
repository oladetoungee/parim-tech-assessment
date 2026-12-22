import { connection } from "next/server";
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

/** One error body for the whole API: `{ error, code?, fields?, ... }`. The client reads it into ApiError. */
export function problem(status: number, error: string, extra: Record<string, unknown> = {}): Response {
  return Response.json({ error, ...extra }, { status });
}

type WriteResult =
  | { ok: true; status: number; expense: unknown }
  | ({ ok: false; status: number; code: string; message: string } & Record<string, unknown>);

/** A command's outcome as a response: the expense on success, otherwise a problem with its code and extras. */
export function writeResponse(outcome: WriteResult): Response {
  if (outcome.ok) return Response.json(outcome.expense, { status: outcome.status });
  const { status, message, ...extra } = outcome;
  return problem(status, message, { ...extra, ok: undefined }); // undefined keys drop out of the JSON
}

/**
 * Wraps a handler that reads or writes the database. It waits for a real request first (with
 * Cache Components, prerendering stops at connection(), outside the try so nothing swallows that),
 * and turns an unexpected failure (the database is down, a bug) into a JSON 500 instead of an HTML page.
 */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    await connection();
    try {
      return await fn(...args);
    } catch (error) {
      console.error(error);
      return problem(500, "Something went wrong on our side. Try again.");
    }
  };
}
