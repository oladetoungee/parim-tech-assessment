"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { isIsoDate, mondayOf, todayInLondon } from "@/lib/format";

/** The new-shift drawer is `?shift=new`; an existing shift is `?shift=<id>`. */
export const NEW_SHIFT = "new";

/**
 * The screen's state lives in the URL, so Back and shared links work:
 * `?week=2026-12-21` picks the week, `?shift=` opens the drawer, `?mock=` picks a mock state.
 */
export function useShiftsParams() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const today = todayInLondon();
  const currentMonday = mondayOf(today);
  const weekParam = searchParams.get("week");
  const monday = isIsoDate(weekParam) ? mondayOf(weekParam) : currentMonday;
  const shiftId = searchParams.get("shift");

  const update = useCallback(
    (patch: Record<string, string | null>, mode: "push" | "replace" = "push") => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(patch)) {
        if (value === null) next.delete(key);
        else next.set(key, value);
      }
      const query = next.toString();
      router[mode](query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  return {
    today,
    monday,
    isCurrentWeek: monday === currentMonday,
    currentMonday,
    shiftId,
    setWeek: useCallback((week: string) => update({ week }), [update]),
    openShift: useCallback((id: string) => update({ shift: id }), [update]),
    closeShift: useCallback(() => update({ shift: null }), [update]),
    setMock: useCallback((mock: string) => update({ mock: mock === "default" ? null : mock }, "replace"), [update]),
  };
}
