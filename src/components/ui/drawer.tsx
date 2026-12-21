"use client";

import { Dialog } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export const Drawer = Dialog.Root;
export const DrawerTitle = Dialog.Title;
export const DrawerDescription = Dialog.Description;
export const DrawerClose = Dialog.Close;

/**
 * A panel that slides in from the right edge. The week stays visible behind it,
 * as in the design, so there is no dimmed overlay.
 */
export function DrawerContent({ className, children, ...props }: ComponentProps<typeof Dialog.Content>) {
  return (
    <Dialog.Portal>
      <Dialog.Content
        className={cn(
          "fixed inset-y-0 right-0 z-40 flex w-drawer max-w-full flex-col overflow-hidden",
          "rounded-l-4xl border border-border bg-surface shadow-xl outline-none",
          "data-[state=closed]:animate-drawer-out data-[state=open]:animate-drawer-in",
          className,
        )}
        {...props}
      >
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
