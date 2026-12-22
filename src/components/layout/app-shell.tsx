"use client";

import { LayoutDashboard, Menu, Receipt, Users, WalletCards, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { MemberAvatar } from "@/features/expenses/components/member-avatar";
import { useMembers } from "@/features/expenses/queries";

const NAV: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
];

/** Sidebar on desktop; on mobile a top bar whose menu opens the same nav in a sheet. */
export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="flex min-h-full flex-1">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-sidebar flex-col border-r bg-card md:flex">
        <SidebarContent />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col md:pl-sidebar">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card px-4 md:hidden">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-sidebar gap-0 p-0 sm:max-w-sidebar">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SidebarContent onNavigate={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <Logo />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <Link href="/expenses" className="flex items-center gap-2 font-semibold text-foreground">
      <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <WalletCards className="size-4" aria-hidden />
      </span>
      Family Budget
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const members = useMembers();
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b px-4">
        <Logo />
      </div>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1 p-3">
        <p className="px-3 pt-2 pb-1 text-xs font-medium text-subtle-foreground">Menu</p>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t p-4">
        <p className="mb-3 flex items-center gap-2 text-xs font-medium text-subtle-foreground">
          <Users className="size-3.5" aria-hidden /> Household
        </p>
        <ul className="space-y-2">
          {(members.data ?? []).map((m) => (
            <li key={m.id} className="flex items-center gap-2 text-sm">
              <MemberAvatar member={m} members={members.data} size="sm" />
              {m.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function PageHeader({ icon: Icon, title, description, actions }: {
  icon: LucideIcon;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
