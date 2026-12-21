"use client";

import { IconAdjustmentsHorizontal } from "@tabler/icons-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isScenario, scenarios, type Scenario } from "../api/mock/mock-client";

/** Forces a state from the mock API, so every UI state can be seen. Goes with the mock in step 2. */
export function UiStateSwitcher({ value, onChange }: { value: Scenario; onChange: (s: Scenario) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`UI state: ${scenarios[value]}. Change`}
        className="flex h-9 items-center gap-1.5 rounded-button border border-border bg-surface px-3 text-xs font-semibold text-foreground-secondary shadow-card hover:text-foreground"
      >
        <IconAdjustmentsHorizontal aria-hidden className="size-4" />
        <span className="hidden sm:inline">UI state:</span> {scenarios[value]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top">
        <DropdownMenuLabel>Mock API state</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => isScenario(v) && onChange(v)}>
          {Object.entries(scenarios).map(([key, label]) => (
            <DropdownMenuRadioItem key={key} value={key}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
