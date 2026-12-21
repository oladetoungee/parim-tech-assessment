"use client";

import { Dialog } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

// A side sheet on Radix Dialog: focus is trapped inside, Escape closes it and
// focus goes back to whatever opened it.

export const Drawer = Dialog.Root;
export const DrawerTrigger = Dialog.Trigger;
export const DrawerClose = Dialog.Close;
export const DrawerTitle = Dialog.Title;
export const DrawerDescription = Dialog.Description;

export function DrawerContent({
  children,
  className,
  side = "right",
  ...props
}: ComponentProps<typeof Dialog.Content> & { children: ReactNode; side?: "right" | "left" }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-overlay data-[state=open]:animate-fade-in" />
      <Dialog.Content
        className={cn(
          "fixed inset-y-0 z-50 flex w-full flex-col overflow-hidden bg-surface shadow-drawer outline-none data-[state=open]:animate-slide-in",
          side === "right"
            ? "right-0 sm:inset-y-2 sm:right-2 sm:w-drawer sm:rounded-2xl sm:border sm:border-border"
            : "left-0 w-nav",
          className,
        )}
        {...props}
      >
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
