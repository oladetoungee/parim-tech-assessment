import { getMockSchedule, type MockState } from "./mock";
import type { Schedule } from "./types";

/* Stand-in for GET /api/schedule until the API exists. */

const DELAY_MS = 400;

export async function fetchSchedule(month: string, state: MockState = "ready"): Promise<Schedule> {
  if (state === "loading") return new Promise(() => {});
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
  if (state === "error") throw new Error("Could not load the schedule.");
  return getMockSchedule(month, state);
}
