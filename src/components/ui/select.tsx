"use client";

import { IconCheck, IconChevronDown } from "@tabler/icons-react";
import { Select as RadixSelect } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SelectProps = ComponentProps<typeof RadixSelect.Root> & {
  id?: string;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  labelledBy?: string;
  children: ReactNode;
  triggerClassName?: string;
  /** Shown in place of the selected item, e.g. while the items are still loading. */
  valueLabel?: ReactNode;
};

export function Select({
  id,
  placeholder,
  invalid,
  describedBy,
  labelledBy,
  children,
  triggerClassName,
  valueLabel,
  ...props
}: SelectProps) {
  return (
    <RadixSelect.Root {...props}>
      <RadixSelect.Trigger
        id={id}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        aria-labelledby={labelledBy}
        className={cn(
          "flex min-h-9 w-full items-center justify-between gap-2 rounded-sm border border-border bg-surface px-3 py-2 text-left text-sm font-semibold text-foreground",
          "data-placeholder:font-normal data-placeholder:text-disabled",
          "focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-tint-strong",
          "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-disabled aria-invalid:border-danger-dark",
          triggerClassName,
        )}
      >
        <RadixSelect.Value placeholder={placeholder}>{valueLabel}</RadixSelect.Value>
        <RadixSelect.Icon>
          <IconChevronDown aria-hidden className="size-4" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={4}
          className="z-50 max-h-select-available w-select-trigger overflow-hidden rounded-sm border border-border bg-surface shadow-card"
        >
          <RadixSelect.Viewport className="p-1">{children}</RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}

export function SelectItem({ value, children, textValue }: { value: string; children: ReactNode; textValue?: string }) {
  return (
    <RadixSelect.Item
      value={value}
      textValue={textValue}
      className="relative flex cursor-pointer items-center rounded-sm py-2 pr-3 pl-8 text-sm text-foreground outline-none select-none data-highlighted:bg-tint-strong data-disabled:text-disabled"
    >
      <RadixSelect.ItemIndicator className="absolute left-2 flex text-success-text">
        <IconCheck aria-hidden className="size-4" />
      </RadixSelect.ItemIndicator>
      <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
    </RadixSelect.Item>
  );
}
