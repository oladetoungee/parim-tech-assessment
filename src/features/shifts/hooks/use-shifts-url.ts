"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { isDateString, londonDate, mondayOf } from "@/lib/time";
import { isScenario, type Scenario } from "../api/mock/mock-client";

/**
 * The week (?week=2026-12-21), the open shift (?shift=new or ?shift=<id>) and the
 * mock UI state (?mock=empty) live in the URL, so Back and links work.
 */
export function useShiftsUrl() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const currentMonday = mondayOf(londonDate(new Date()));
  const weekParam = params.get("week");
  const week = weekParam && isDateString(weekParam) ? mondayOf(weekParam) : currentMonday;
  const shift = params.get("shift");
  const mockParam = params.get("mock");
  const scenario: Scenario = isScenario(mockParam) ? mockParam : "live";

  const go = useCallback(
    (changes: Record<string, string | null>, how: "push" | "replace" = "push") => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) next.delete(key);
        else next.set(key, value);
      }
      const query = next.toString();
      router[how](query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  return {
    week,
    currentMonday,
    isCurrentWeek: week === currentMonday,
    shift,
    scenario,
    setWeek: useCallback((monday: string) => go({ week: monday, shift: null }), [go]),
    openShift: useCallback((id: string) => go({ shift: id }), [go]),
    closeShift: useCallback(() => go({ shift: null }, "replace"), [go]),
    setScenario: useCallback((s: Scenario) => go({ mock: s === "live" ? null : s }, "replace"), [go]),
  };
}
