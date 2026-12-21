"use client";

import {
  IconArrowLeft,
  IconCalendarMonth,
  IconChartHistogram,
  IconLayoutDashboard,
  IconMenu2,
  IconSettings2,
  IconUsers,
  type Icon,
} from "@tabler/icons-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";

type NavItem = { label: string; icon: Icon; href?: string };

/** Only Shifts is built. The others are in the design and lead nowhere yet. */
const items: NavItem[] = [
  { label: "Dashboard", icon: IconLayoutDashboard },
  { label: "Shifts", icon: IconCalendarMonth, href: "/shifts" },
  { label: "Employees", icon: IconUsers },
  { label: "Reports", icon: IconChartHistogram },
];

const settings: NavItem = { label: "Settings", icon: IconSettings2 };

export function SideNav({ active = "Shifts" }: { active?: string }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex h-dvh shrink-0 flex-col bg-surface-dark-tertiary pb-4 transition-all",
        collapsed ? "w-nav-collapsed" : "w-nav",
      )}
    >
      <div className={cn("flex p-1", collapsed ? "justify-center" : "justify-end")}>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand navigation" : "Minimize navigation"}
          className="flex items-center gap-2 rounded-xl px-4 py-1.5 text-b4 font-light text-fg-disabled hover:text-fg-inverse-secondary"
        >
          {collapsed ? (
            <IconMenu2 className="size-5 text-fg-inverse" />
          ) : (
            <>
              Minimize
              <IconArrowLeft className="size-4 text-fg-inverse" />
            </>
          )}
        </button>
      </div>

      <div className="flex justify-center px-2 py-4">
        {collapsed ? (
          <Image src="/coral-mark.svg" alt="Coral" width={32} height={32} />
        ) : (
          <Image src="/coral-logo.svg" alt="Coral" width={89} height={24} priority />
        )}
      </div>

      <ul className="flex flex-1 flex-col gap-px overflow-y-auto p-1">
        {items.map((item) => (
          <li key={item.label}>
            <NavLink item={item} active={item.label === active} collapsed={collapsed} />
          </li>
        ))}
        <li className="mt-auto">
          <NavLink item={settings} active={false} collapsed={collapsed} />
        </li>
      </ul>

      <div className={cn("flex items-center gap-2.5 py-3", collapsed ? "justify-center" : "pr-3 pl-4")}>
        <Avatar name="Entie LD" src="/avatars/manager.jpg" size="md" />
        {!collapsed && <span className="flex-1 truncate text-b2 text-fg-inverse">Entie LD</span>}
      </div>
    </nav>
  );
}

function NavLink({ item, active, collapsed }: { item: NavItem; active: boolean; collapsed: boolean }) {
  const Icon = item.icon;
  const className = cn(
    "flex h-11 items-center gap-3 rounded-md py-3 text-b2",
    collapsed ? "justify-center px-0" : "px-4",
    active ? "bg-surface-dark font-bold text-fg-inverse" : "text-fg-disabled",
  );
  const content = (
    <>
      <Icon className="size-4 shrink-0" />
      <span className={cn(collapsed && "sr-only")}>{item.label}</span>
    </>
  );

  if (!item.href) {
    return (
      <span aria-disabled className={cn(className, "cursor-default")} title="Not part of this build">
        {content}
      </span>
    );
  }
  return (
    <Link href={item.href} aria-current={active ? "page" : undefined} className={cn(className, "hover:bg-surface-dark")}>
      {content}
    </Link>
  );
}
