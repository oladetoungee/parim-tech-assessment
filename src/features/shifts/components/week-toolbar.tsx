"use client";

import { IconCaretDownFilled, IconClock, IconFilter, IconUsers } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { addDays, formatWeekRange } from "@/lib/format";

type WeekToolbarProps = {
  monday: string;
  currentMonday: string;
  onWeekChange: (monday: string) => void;
};

/**
 * The toolbar above the grid. Staff view, Month, and the Status and Team filters
 * are in the design but out of scope, so they show and stay disabled.
 */
export function WeekToolbar({ monday, currentMonday, onWeekChange }: WeekToolbarProps) {
  const isCurrent = monday === currentMonday;
  const weeks = [
    { label: "Previous week", monday: addDays(monday, -7) },
    { label: "Next week", monday: addDays(monday, 7) },
  ];

  return (
    <div className="flex items-center gap-6 border-b border-border bg-surface-secondary p-4">
      <div className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-2">
        <SegmentedControl
          label="View"
          value="shift"
          className="w-56"
          options={[
            { value: "shift", label: "Shift view", icon: <IconClock className="size-3" /> },
            { value: "staff", label: "Staff view", icon: <IconUsers className="size-3" />, disabled: true },
          ]}
        />
        <FilterChip label="Status" value="All" />
        <FilterChip label="Team" value="All" />
        <span className="text-b4 font-semibold text-fg-disabled underline">+ Advanced filter</span>
      </div>
      <div className="flex items-center gap-3">
        <SegmentedControl
          label="Range"
          value="week"
          className="w-36"
          options={[
            { value: "week", label: "Week" },
            { value: "month", label: "Month", disabled: true },
          ]}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" aria-label={`Week of ${formatWeekRange(monday)}. Change week`}>
              {isCurrent ? "Current Week" : formatWeekRange(monday)}
              <IconCaretDownFilled className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {weeks.map((w) => (
              <DropdownMenuItem key={w.label} onSelect={() => onWeekChange(w.monday)}>
                {w.label}
                <span className="text-b3 text-fg-subtitle">{formatWeekRange(w.monday)}</span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={isCurrent} onSelect={() => onWeekChange(currentMonday)}>
              Current week
              <span className="text-b3 text-fg-subtitle">{formatWeekRange(currentMonday)}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function FilterChip({ label, value }: { label: string; value: ReactNode }) {
  return (
    <button
      type="button"
      disabled
      title="Filters are not part of this build"
      className="flex items-center gap-1.5 rounded-xl bg-surface-tertiary px-2.5 py-2 text-b2 text-fg disabled:cursor-not-allowed"
    >
      <IconFilter className="size-4" />
      {label}
      <b>{value}</b>
    </button>
  );
}
