"use client";

import { IconCaretDownFilled, IconChevronLeft, IconChevronRight, IconClock, IconFilter, IconUsers } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/cn";
import { addDays, formatWeekRange } from "@/lib/time";

function Segmented({ items }: { items: { label: string; icon?: React.ReactNode; active?: boolean }[] }) {
  return (
    <div className="flex rounded-xl bg-surface-muted p-1">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          aria-pressed={item.active}
          disabled={!item.active}
          title={item.active ? undefined : `${item.label} isn't part of this build`}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm",
            item.active ? "bg-surface font-bold text-foreground shadow-card" : "text-disabled",
          )}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
}

function FilterChip({ label }: { label: string }) {
  return (
    <button
      type="button"
      disabled
      title="Filters aren't part of this build"
      className="flex h-10 items-center gap-1.5 rounded-xl bg-surface-muted px-3 text-sm text-foreground-secondary disabled:cursor-not-allowed"
    >
      <IconFilter aria-hidden className="size-4" /> {label} <span className="font-bold">All</span>
    </button>
  );
}

export function WeekToolbar({
  week,
  currentMonday,
  onWeekChange,
}: {
  week: string;
  currentMonday: string;
  onWeekChange: (monday: string) => void;
}) {
  const offset = Math.round((Date.parse(week) - Date.parse(currentMonday)) / (7 * 864e5));
  const label =
    offset === 0 ? "Current week" : offset === 1 ? "Next week" : offset === -1 ? "Last week" : formatWeekRange(week);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border px-2 py-2 sm:px-4 sm:py-3">
      <div className="hidden items-center gap-2 lg:flex">
        <Segmented
          items={[
            { label: "Shift view", icon: <IconClock aria-hidden className="size-4" />, active: true },
            { label: "Staff view", icon: <IconUsers aria-hidden className="size-4" /> },
          ]}
        />
        <div className="hidden items-center gap-2 xl:flex">
          <FilterChip label="Status" />
          <FilterChip label="Team" />
        </div>
      </div>

      <h1 className="min-w-0 flex-1 truncate text-sm font-bold text-foreground lg:sr-only">
        Shifts <span className="font-normal text-muted">· {formatWeekRange(week)}</span>
      </h1>

      <div className="ml-auto flex items-center gap-2">
        <div className="hidden sm:flex">
          <Segmented items={[{ label: "Week", active: true }, { label: "Month" }]} />
        </div>
        <Button variant="ghost" size="icon" aria-label="Previous week" onClick={() => onWeekChange(addDays(week, -7))}>
          <IconChevronLeft aria-hidden className="size-5" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" className="h-10 min-w-36 justify-between rounded-xl" aria-label={`Week: ${label}, ${formatWeekRange(week)}. Change week`}>
              {label}
              <IconCaretDownFilled aria-hidden className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => onWeekChange(currentMonday)}>Current week</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onWeekChange(addDays(currentMonday, 7))}>Next week</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onWeekChange(addDays(currentMonday, -7))}>Last week</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="icon" aria-label="Next week" onClick={() => onWeekChange(addDays(week, 7))}>
          <IconChevronRight aria-hidden className="size-5" />
        </Button>
      </div>
    </div>
  );
}
