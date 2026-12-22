import { getMockSchedule, type MockState } from "./mock";
import type { Entry, Schedule } from "./types";

/* Stand-in for the schedule API until it exists. Changes live in memory and
   no rules are checked; the real API brings those. */

const DELAY_MS = 400;
const store = new Map<string, Schedule>();

export type EntryInput = Omit<Entry, "id">;

/** A 422 from the API: the message belongs next to one field. */
export class FieldError extends Error {
  constructor(
    readonly field: keyof EntryInput,
    message: string,
  ) {
    super(message);
  }
}

const wait = () => new Promise((resolve) => setTimeout(resolve, DELAY_MS));

export async function fetchSchedule(month: string, state: MockState = "ready"): Promise<Schedule> {
  if (state === "loading") return new Promise(() => {});
  await wait();
  if (state === "error") throw new Error("The server did not respond. Check your connection and reload.");
  if (state === "empty") return getMockSchedule(month, "empty");
  if (!store.has(month)) store.set(month, getMockSchedule(month, "ready"));
  return store.get(month)!;
}

export async function saveEntry(month: string, input: EntryInput, id: string | null, state: MockState) {
  await wait();
  if (state === "save-error") throw new FieldError("startDate", "This overlaps another entry for this person.");
  const schedule = store.get(month);
  if (!schedule) return;
  const entries = id
    ? schedule.entries.map((entry) => (entry.id === id ? { ...input, id } : entry))
    : [...schedule.entries, { ...input, id: crypto.randomUUID() }];
  store.set(month, { ...schedule, entries });
}

export async function deleteEntry(month: string, id: string) {
  await wait();
  const schedule = store.get(month);
  if (schedule) store.set(month, { ...schedule, entries: schedule.entries.filter((entry) => entry.id !== id) });
}
