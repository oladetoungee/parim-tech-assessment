import type { ReactNode } from "react";
import { SideNav } from "./side-nav";

/** The iPad layout: dark side navigation, then the page on a rounded card. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh overflow-hidden bg-surface-dark-tertiary">
      <SideNav />
      <main className="relative flex min-w-0 flex-1 flex-col p-2">{children}</main>
    </div>
  );
}
