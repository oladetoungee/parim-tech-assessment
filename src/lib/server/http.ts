import "server-only";
import { connection } from "next/server";
import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import type { ApiErrorBody, ErrorCode } from "@/lib/schemas/api";

/**
 * Helpers that keep the Route Handlers thin. Handlers throw an ApiError for an
 * expected failure; `route` turns it into `{ error: { code, message, ... } }`
 * with its status, and anything else into a 500.
 */

const STATUS: Record<ErrorCode, number> = {
  VALIDATION: 400,
  NOT_FOUND: 404,
  SCHEDULE_CONFLICT: 409,
  STALE_VERSION: 409,
  INTERNAL: 500,
};

export function apiError(code: ErrorCode, message: string, extra?: Omit<ApiErrorBody["error"], "code" | "message">) {
  return new ApiError(STATUS[code], { error: { code, message, ...extra } });
}

/** A message for each field that broke a rule: the first one per field. */
function fieldMessages(error: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_";
    fields[key] ??= issue.message;
  }
  return fields;
}

export function validationError(error: z.ZodError) {
  return apiError("VALIDATION", "Some fields need fixing.", { fields: fieldMessages(error) });
}

/** Parses with a Zod schema, or throws a 400 that lists each field. */
export function parse<S extends z.ZodType>(schema: S, data: unknown): z.infer<S> {
  const result = schema.safeParse(data);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw apiError("VALIDATION", "The request body must be JSON.");
  }
}

/** The query string as a plain object, for parsing with a schema. */
export function searchParamsOf(request: Request) {
  return Object.fromEntries(new URL(request.url).searchParams);
}

export function toErrorResponse(error: unknown) {
  if (error instanceof ApiError) return Response.json(error.body, { status: error.status });
  console.error(error);
  const body: ApiErrorBody = { error: { code: "INTERNAL", message: "Something went wrong on our side." } };
  return Response.json(body, { status: 500 });
}

/**
 * Wraps a Route Handler: it always runs at request time (Cache Components
 * would otherwise prerender a GET that reads no request data), and errors
 * come back in the API's error shape.
 */
export function route<C>(handler: (request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    // Outside the try: during a build, Next.js interrupts the prerender through this call, and must see it throw.
    await connection();
    try {
      return await handler(request, context);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}
