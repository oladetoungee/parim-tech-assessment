"use client";

import { ToggleGroup } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Option = { value: string; label: string; icon?: ReactNode; disabled?: boolean };

type SegmentedControlProps = {
  label: string;
  value: string;
  options: Option[];
  onValueChange?: (value: string) => void;
  className?: string;
};

/** The pill switch from the toolbar: "Shift view | Staff view", "Week | Month". */
export function SegmentedControl({ label, value, options, onValueChange, className }: SegmentedControlProps) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(v) => v && onValueChange?.(v)}
      className={cn("flex rounded-xl bg-surface-tertiary p-0.75", className)}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          className={cn(
            "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-1.25 text-b2 whitespace-nowrap",
            "text-fg-disabled data-[state=on]:bg-surface data-[state=on]:font-bold data-[state=on]:text-fg data-[state=on]:shadow-xs",
            "focus-visible:outline-2 focus-visible:outline-brand",
          )}
        >
          {o.icon}
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
