"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MOCK_STATES, useMockState, type MockState } from "../mocks/mock-state";

/** Picks the UI state the mock API plays. Goes away in step 2 with the mock API. */
export function MockStateSwitcher({ onChange }: { onChange: (state: MockState) => void }) {
  const state = useMockState();
  return (
    <div className="absolute bottom-4 left-4 z-30 w-48 rounded-2xl bg-surface-dark p-1.5 shadow-xl">
      <p id="mock-state-label" className="px-1 pb-1 text-b4 font-semibold text-fg-inverse-secondary uppercase">
        Mock data
      </p>
      <Select value={state} onValueChange={(v) => onChange(v as MockState)}>
        <SelectTrigger aria-labelledby="mock-state-label" className="py-1 text-b3">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="w-64">
          {Object.entries(MOCK_STATES).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
