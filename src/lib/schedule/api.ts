import type { Entry, Schedule } from "./types";
import type { EntryInput } from "./validation";

/* Browser client for the schedule API (doc/plan.md). */

/** A 422 from the API: the message belongs next to one field. */
export class FieldError extends Error {
  constructor(
    readonly field: keyof EntryInput,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers: { "content-type": "application/json" } });
  } catch {
    throw new Error("The server did not respond. Check your connection and reload.");
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => ({}));
  if (response.ok) return body as T;
  if (response.status === 422 && body.field) throw new FieldError(body.field, body.message);
  throw new Error(body.message ?? "Something went wrong. Try again.");
}

export function fetchSchedule(month: string) {
  return request<Schedule>(`/api/schedule?month=${month}`);
}

export function saveEntry(input: EntryInput, id: string | null) {
  return request<{ entry: Entry; warning: string | null }>(id ? `/api/entries/${id}` : "/api/entries", {
    method: id ? "PATCH" : "POST",
    body: JSON.stringify(input),
  });
}

export function deleteEntry(id: string) {
  return request<void>(`/api/entries/${id}`, { method: "DELETE" });
}
