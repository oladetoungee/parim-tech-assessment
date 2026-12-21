"use client";

import {
  IconArrowNarrowLeft,
  IconArrowNarrowRight,
  IconCalendarMonth,
  IconChartHistogram,
  IconLayoutDashboard,
  IconMenu2,
  IconSettings2,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useState, type ComponentType } from "react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";

type Item = { label: string; icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>; current?: boolean };

const items: Item[] = [
  { label: "Dashboard", icon: IconLayoutDashboard },
  { label: "Shifts", icon: IconCalendarMonth, current: true },
  { label: "Employees", icon: IconUsers },
  { label: "Reports", icon: IconChartHistogram },
  { label: "Settings", icon: IconSettings2 },
];

const USER = "Entie LD";

function Logo({ compact }: { compact: boolean }) {
  return (
    <div className={cn("flex items-center gap-1 px-4 py-4", compact && "justify-center px-0")}>
      <span className="text-2xl font-bold tracking-tight text-danger-dark">{compact ? "C" : "Coral"}</span>
      {compact ? null : (
        <span className="rounded-xs bg-brand px-1 text-2xs font-bold text-inverse">LAB</span>
      )}
    </div>
  );
}

function NavItems({ compact }: { compact: boolean }) {
  return (
    <ul className="flex flex-col gap-px p-1">
      {items.map(({ label, icon: Icon, current }) => (
        <li key={label}>
          {current ? (
            <Link
              href="/"
              aria-current="page"
              title={compact ? label : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-sm bg-ink-3 px-4 text-sm font-bold text-inverse",
                compact && "justify-center px-0",
              )}
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              <span className={cn(compact && "sr-only")}>{label}</span>
            </Link>
          ) : (
            // Only the shift view is part of this build; the rest are shown, not linked.
            <span
              aria-disabled="true"
              title={`${label} isn't part of this build`}
              className={cn(
                "flex h-11 cursor-not-allowed items-center gap-3 rounded-sm px-4 text-sm text-disabled",
                compact && "justify-center px-0",
              )}
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              <span className={cn(compact && "sr-only")}>{label}</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function User({ compact }: { compact: boolean }) {
  return (
    <div className={cn("mt-auto flex items-center gap-2.5 px-4 py-3", compact && "justify-center px-0")}>
      <Avatar name={USER} />
      <span className={cn("truncate text-sm text-inverse", compact && "sr-only")}>{USER}</span>
    </div>
  );
}

/**
 * Open (160px) on large screens, icons only (64px) on tablets or when minimised,
 * and a top bar with a menu sheet on phones.
 */
export function SideNav() {
  const [minimised, setMinimised] = useState(false);

  return (
    <>
      <nav
        aria-label="Main"
        className={cn(
          "hidden shrink-0 flex-col bg-ink-1 md:flex md:w-nav-collapsed",
          !minimised && "lg:w-nav",
        )}
      >
        <div className="hidden justify-end p-1 lg:flex">
          <button
            type="button"
            onClick={() => setMinimised((m) => !m)}
            aria-label={minimised ? "Expand navigation" : "Minimise navigation"}
            aria-expanded={!minimised}
            className={cn(
              "flex h-9 items-center gap-2 rounded-button px-3 text-2xs font-light text-disabled hover:text-inverse",
              minimised && "w-full justify-center px-0",
            )}
          >
            {minimised ? (
              <IconArrowNarrowRight aria-hidden className="size-4" />
            ) : (
              <>
                Minimise <IconArrowNarrowLeft aria-hidden className="size-4" />
              </>
            )}
          </button>
        </div>
        {/* Tablets always get the compact rail; large screens follow the toggle. */}
        <div className="flex flex-1 flex-col lg:hidden">
          <Logo compact />
          <NavItems compact />
          <User compact />
        </div>
        <div className="hidden flex-1 flex-col lg:flex">
          <Logo compact={minimised} />
          <NavItems compact={minimised} />
          <User compact={minimised} />
        </div>
      </nav>
      <MobileBar />
    </>
  );
}

function MobileBar() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-2 bg-ink-1 px-2 py-1 md:hidden">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          aria-label="Open navigation"
          className="flex size-11 items-center justify-center rounded-sm text-inverse hover:bg-ink-3"
        >
          <IconMenu2 aria-hidden className="size-6" />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-overlay data-[state=open]:animate-fade-in" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink-1 outline-none">
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <div className="flex items-center justify-between pr-2">
              <Logo compact={false} />
              <Dialog.Close
                aria-label="Close navigation"
                className="flex size-11 items-center justify-center rounded-sm text-inverse hover:bg-ink-3"
              >
                <IconX aria-hidden className="size-5" />
              </Dialog.Close>
            </div>
            <nav aria-label="Main">
              <NavItems compact={false} />
            </nav>
            <User compact={false} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Logo compact={false} />
    </div>
  );
}
