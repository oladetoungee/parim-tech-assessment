"use client";

import { DropdownMenu as RadixMenu } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export const DropdownMenu = RadixMenu.Root;
export const DropdownMenuTrigger = RadixMenu.Trigger;

export function DropdownMenuContent({ children, className, ...props }: ComponentProps<typeof RadixMenu.Content>) {
  return (
    <RadixMenu.Portal>
      <RadixMenu.Content
        sideOffset={4}
        align="end"
        className={cn("z-50 min-w-48 rounded-sm border border-border bg-surface p-1 shadow-card", className)}
        {...props}
      >
        {children}
      </RadixMenu.Content>
    </RadixMenu.Portal>
  );
}

export function DropdownMenuItem({
  children,
  className,
  ...props
}: ComponentProps<typeof RadixMenu.Item> & { children: ReactNode }) {
  return (
    <RadixMenu.Item
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-sm text-foreground outline-none select-none",
        "data-highlighted:bg-tint-strong data-disabled:cursor-not-allowed data-disabled:text-disabled",
        className,
      )}
      {...props}
    >
      {children}
    </RadixMenu.Item>
  );
}

export function DropdownMenuLabel({ children }: { children: ReactNode }) {
  return <RadixMenu.Label className="px-3 py-1.5 text-xs font-bold text-muted">{children}</RadixMenu.Label>;
}

export function DropdownMenuSeparator() {
  return <RadixMenu.Separator className="my-1 h-px bg-border" />;
}

export const DropdownMenuRadioGroup = RadixMenu.RadioGroup;

export function DropdownMenuRadioItem({
  children,
  ...props
}: ComponentProps<typeof RadixMenu.RadioItem> & { children: ReactNode }) {
  return (
    <RadixMenu.RadioItem
      className="relative flex cursor-pointer items-center rounded-sm py-2 pr-3 pl-7 text-sm text-foreground outline-none select-none data-highlighted:bg-tint-strong"
      {...props}
    >
      <RadixMenu.ItemIndicator className="absolute left-2.5 size-2 rounded-full bg-success" />
      {children}
    </RadixMenu.RadioItem>
  );
}
