"use client";

import { useEffect, useRef, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import {
  addDays,
  formatDayHeader,
  formatHours,
  formatMoney,
  formatMoneyShort,
  isoWeekNumber,
  londonParts,
} from "@/lib/format";
import type { Week } from "@/lib/schemas/api";
import { layoutDay } from "../week-layout";
import { ShiftCard } from "./shift-card";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
/** The grid opens scrolled to the start of a working day. */
const FIRST_VISIBLE_HOUR = 7;

type WeekGridProps = {
  monday: string;
  today: string;
  /** Missing while the week loads or failed to load. */
  week?: Week;
  loading?: boolean;
  onOpenShift?: (id: string) => void;
};

export function WeekGrid({ monday, today, week, loading = false, onOpenShift }: WeekGridProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const isCurrentWeek = dates.includes(today);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const hour = Number.parseFloat(getComputedStyle(el).getPropertyValue("--spacing-hour")) || 3;
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    el.scrollTop = FIRST_VISIBLE_HOUR * hour * rem;
  }, [monday]);

  return (
    <div ref={scroller} className="relative flex-1 overflow-auto" aria-busy={loading || undefined}>
      <div className="min-w-max">
        {/* Day headers stay in view while the hours scroll. */}
        <div className="sticky top-0 z-30 flex">
          <WeekCorner monday={monday} week={week} loading={loading} />
          {dates.map((date, i) => (
            <DayHeader key={date} date={date} isToday={date === today} day={week?.days[i]} loading={loading} />
          ))}
        </div>

        <div className="relative flex">
          <div className="sticky left-0 z-10 w-time-col shrink-0 bg-surface-secondary">
            {HOURS.map((h) => (
              <div key={h} className="relative h-hour border-r border-border">
                {h > 0 && (
                  <span className="absolute right-2 -translate-y-1/2 text-b3 text-fg-subtitle">
                    {String(h).padStart(2, "0")}:00
                  </span>
                )}
              </div>
            ))}
          </div>

          {dates.map((date) => (
            <div
              key={date}
              className={cn(
                "relative min-w-32 flex-1",
                date === today ? "bg-brand-tint" : "bg-surface-secondary",
              )}
            >
              {HOURS.map((h) => (
                <div key={h} className="h-hour border-r border-b border-border" />
              ))}
              {loading && <LoadingCards seed={date} />}
              {week &&
                onOpenShift &&
                layoutDay(week.shifts, date).map((placed) => (
                  <ShiftCard key={placed.shift.id} placed={placed} onOpen={onOpenShift} />
                ))}
            </div>
          ))}

          {isCurrentWeek && <NowLine />}
        </div>
      </div>
    </div>
  );
}

function WeekCorner({ monday, week, loading }: { monday: string; week?: Week; loading: boolean }) {
  const over = week?.overBudget ?? false;
  return (
    <div
      className={cn(
        "sticky left-0 z-10 flex w-time-col shrink-0 flex-col border-r border-b border-border px-2 pt-1 pb-4",
        over ? "bg-error-tint" : "bg-surface-tertiary",
      )}
    >
      <span className="text-b4 text-fg-secondary uppercase">W{isoWeekNumber(monday)}</span>
      {loading ? (
        <Skeleton className="my-1.5 h-5 w-14" />
      ) : (
        <span className={cn("flex h-8 items-center text-t3 font-bold", over ? "text-error-text" : "text-fg")}>
          {week ? formatMoneyShort(week.totalCostCents) : "–"}
        </span>
      )}
      {week && over ? (
        <span className="text-b4 font-semibold text-error-text">
          -{formatMoneyShort(week.totalCostCents - week.budgetCents)}
        </span>
      ) : (
        <Popover>
          <PopoverTrigger className="text-left text-b4 font-semibold text-success-text underline" disabled={!week}>
            Weekly Budget →
          </PopoverTrigger>
          {week && (
            <PopoverContent className="w-56">
              <p className="text-b2 font-bold text-fg">Weekly budget</p>
              <dl className="mt-2 grid grid-cols-2 gap-y-1 text-b3">
                <dt className="text-fg-subtitle">Budget</dt>
                <dd className="text-right font-bold text-fg">{formatMoney(week.budgetCents)}</dd>
                <dt className="text-fg-subtitle">This week</dt>
                <dd className="text-right font-bold text-fg">{formatMoney(week.totalCostCents)}</dd>
              </dl>
            </PopoverContent>
          )}
        </Popover>
      )}
    </div>
  );
}

function DayHeader({
  date,
  isToday,
  day,
  loading,
}: {
  date: string;
  isToday: boolean;
  day?: Week["days"][number];
  loading: boolean;
}) {
  const { weekday, day: dayNumber } = formatDayHeader(date);
  return (
    <div
      className={cn(
        "flex min-w-32 flex-1 flex-col border-r border-b border-border px-2 pt-1 pb-4",
        isToday ? "bg-surface-tertiary" : "bg-surface-secondary",
      )}
      aria-current={isToday ? "date" : undefined}
    >
      <span className="text-b4 text-fg-secondary uppercase">{weekday}</span>
      <span className="text-t1 font-bold text-fg">{dayNumber}</span>
      {loading ? (
        <Skeleton className="mt-0.5 h-3 w-16" />
      ) : !day ? (
        <span className="text-b4 text-fg-secondary">–</span>
      ) : (
        <span className="flex gap-1 text-b4 text-fg-secondary">
          {formatHours(day.minutes)}
          <span aria-hidden>·</span>
          <span className={cn("font-semibold", day.overBudget && "text-error-text")}>
            {formatMoneyShort(day.costCents)}
            {day.overBudget && <span className="sr-only"> (over the day&apos;s budget)</span>}
          </span>
        </span>
      )}
    </div>
  );
}

/** A few placeholder cards so the loading grid looks like a week. */
function LoadingCards({ seed }: { seed: string }) {
  const blocks = Number(seed.slice(-1)) % 2 === 0 ? [{ start: 8, hours: 4 }] : [{ start: 9, hours: 3 }, { start: 13, hours: 5 }];
  return blocks.map((b) => (
    <Skeleton
      key={b.start}
      className="absolute inset-x-px rounded-t-xs rounded-b-2xl"
      style={{ top: `calc(var(--spacing-hour) * ${b.start})`, height: `calc(var(--spacing-hour) * ${b.hours})` }}
    />
  ));
}

function NowLine() {
  const minutes = useLondonMinutes();
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 z-10 h-px bg-warning"
      style={{ top: `calc(var(--spacing-hour) * ${minutes / 60})` }}
    />
  );
}

/** Minutes past midnight in London, updated every minute. */
function useLondonMinutes() {
  const [minutes, setMinutes] = useState(() => londonParts(new Date()).minutes);
  useEffect(() => {
    const id = setInterval(() => setMinutes(londonParts(new Date()).minutes), 60_000);
    return () => clearInterval(id);
  }, []);
  return minutes;
}
