"use client";

import { IconCheck, IconChevronDown } from "@tabler/icons-react";
import { Select as SelectPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { fieldBox } from "./input";

export const Select = SelectPrimitive.Root;
export const SelectValue = SelectPrimitive.Value;

export function SelectTrigger({ className, children, ...props }: ComponentProps<typeof SelectPrimitive.Trigger>) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        fieldBox,
        "border-border justify-between text-left outline-none data-[placeholder]:font-normal data-[placeholder]:text-fg-subtitle",
        "focus-visible:border-brand-light disabled:bg-surface-tertiary aria-[invalid=true]:border-error",
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1">{children}</span>
      <SelectPrimitive.Icon>
        <IconChevronDown className="size-4 shrink-0" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({ className, children, ...props }: ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position="popper"
        sideOffset={4}
        className={cn(
          "z-50 w-select-trigger overflow-hidden rounded-2xl border border-border bg-surface p-1 shadow-xl",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({
  className,
  children,
  description,
  ...props
}: ComponentProps<typeof SelectPrimitive.Item> & { description?: ReactNode }) {
  return (
    <SelectPrimitive.Item
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-b2 text-fg outline-none select-none",
        "data-[highlighted]:bg-tint data-[state=checked]:font-bold",
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1">
        <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
        {description && <span className="block text-b3 font-normal text-fg-subtitle">{description}</span>}
      </span>
      <SelectPrimitive.ItemIndicator>
        <IconCheck className="size-4 text-success-text" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}
