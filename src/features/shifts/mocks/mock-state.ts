"use client";

import { useSearchParams } from "next/navigation";

/**
 * Which UI state the mock API plays, picked with `?mock=` in the URL.
 * Step 2 replaces the mock API with the Route Handlers and removes this.
 */
export const MOCK_STATES = {
  default: "Data",
  loading: "Loading",
  empty: "Empty week",
  error: "Load error, then Retry works",
  conflict: "Publish: schedule conflict",
  stale: "Re-publish: edited by someone else",
  "save-error": "Publish: server error",
} as const;

export type MockState = keyof typeof MOCK_STATES;

export function parseMockState(value: string | null | undefined): MockState {
  return value && value in MOCK_STATES ? (value as MockState) : "default";
}

export function useMockState(): MockState {
  return parseMockState(useSearchParams().get("mock"));
}
