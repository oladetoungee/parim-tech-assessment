"use client";

import { IconX } from "@tabler/icons-react";
import { Dialog as RadixDialog } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "./button";

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-overlay data-[state=open]:animate-fade-in" />
        <RadixDialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-full w-full max-w-lg -translate-1/2 flex-col overflow-hidden rounded-2xl bg-surface shadow-drawer outline-none data-[state=open]:animate-fade-in">
          <div className="flex items-start justify-between gap-4 border-b border-border p-4">
            <div>
              <RadixDialog.Title className="text-lg font-bold text-foreground">{title}</RadixDialog.Title>
              {description ? (
                <RadixDialog.Description className="text-xs text-muted">{description}</RadixDialog.Description>
              ) : null}
            </div>
            <RadixDialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Close">
                <IconX aria-hidden className="size-5" />
              </Button>
            </RadixDialog.Close>
          </div>
          <div className="overflow-y-auto p-4">{children}</div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
