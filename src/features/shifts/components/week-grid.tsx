"use client";

import { IconAlertCircle, IconArrowNarrowRight, IconCalendarOff, IconPlus, IconRefresh } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatMoneyCompact } from "@/lib/money";
import type { DaySummary, Shift, WeekResponse } from "@/lib/schemas/api";
import { gridPlacement, layoutLanes, shiftDay } from "@/lib/shift-rules";
import {
  dayOfMonth,
  formatHours,
  formatLongDate,
  formatWeekday,
  isoWeek,
  londonDate,
  londonMinuteOfDay,
  weekDates,
} from "@/lib/time";
import { ShiftCard } from "./shift-card";

const DAY_MINUTES = 24 * 60;
/** Cards are at least this tall (in minutes of grid), so their content fits. */
const MIN_CARD_MINUTES = 200;
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const pct = (minutes: number) => `${(minutes / DAY_MINUTES) * 100}%`;

type Props = {
  week: string;
  data: WeekResponse | undefined;
  status: "pending" | "error" | "success";
  isFetching: boolean;
  now: Date | null;
  onRetry: () => void;
  onOpenShift: (id: string) => void;
  onAssign: (id: string) => void;
  onNewShift: () => void;
  onOpenBudget: () => void;
};

export function WeekGrid({ week, data, status, isFetching, now, onRetry, onOpenShift, onAssign, onNewShift, onOpenBudget }: Props) {
  const dates = useMemo(() => weekDates(week), [week]);
  const today = now ? londonDate(now) : null;
  const todayIndex = today ? dates.indexOf(today) : -1;
  // Phones show one day at a time.
  const [picked, setPicked] = useState<{ week: string; index: number } | null>(null);
  const selected = picked?.week === week ? picked.index : Math.max(0, todayIndex);

  const scroller = useRef<HTMLDivElement>(null);
  const scrolledFor = useRef<string | null>(null);
  useEffect(() => {
    // Start the day at 07:00, or an hour before now on today's week.
    const el = scroller.current;
    if (!el || status !== "success" || scrolledFor.current === week) return;
    scrolledFor.current = week;
    const hourPx = el.querySelector<HTMLElement>("[data-hour]")?.offsetHeight ?? 48;
    const hour = todayIndex >= 0 && now ? Math.max(0, londonMinuteOfDay(now) / 60 - 1) : 7;
    el.scrollTop = hour * hourPx;
  }, [status, week, todayIndex, now]);

  if (status === "error") {
    return (
      <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <IconAlertCircle aria-hidden className="size-10 text-danger" />
        <h2 className="text-lg font-bold text-foreground">This week couldn&apos;t be loaded</h2>
        <p className="max-w-sm text-sm text-muted">Check your connection and try again.</p>
        <Button variant="primary" onClick={onRetry} loading={isFetching}>
          <IconRefresh aria-hidden className="size-4" /> Retry
        </Button>
      </div>
    );
  }

  const loading = status === "pending";
  const days = data?.days;
  const shifts = data?.shifts ?? [];
  const showNowLine = !loading && todayIndex >= 0 && now;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col" aria-busy={loading || undefined}>
      {loading ? <span className="sr-only" role="status">Loading the week</span> : null}

      {/* Phones: pick a day. */}
      <div className="flex items-stretch gap-0.5 overflow-x-auto border-b border-border px-2 py-2 md:hidden" role="group" aria-label="Day">
        <WeekTotal week={week} data={data} loading={loading} onOpenBudget={onOpenBudget} compact />
        {dates.map((date, i) => (
          <button
            key={date}
            type="button"
            onClick={() => setPicked({ week, index: i })}
            aria-pressed={i === selected}
            aria-label={`${formatLongDate(date)}${days?.[i].overBudget ? ", over budget" : ""}`}
            className={cn(
              "flex min-w-10 flex-1 flex-col items-center rounded-sm py-1 text-foreground",
              i === selected ? "bg-ink-3 text-inverse" : "hover:bg-tint-strong",
            )}
          >
            <span className="text-2xs uppercase">{formatWeekday(date)}</span>
            <span className="text-base font-bold">{dayOfMonth(date)}</span>
            {days?.[i].overBudget ? <span aria-hidden className="size-1.5 rounded-full bg-danger-dark" /> : null}
          </button>
        ))}
      </div>

      <div ref={scroller} className="relative min-h-0 flex-1 overflow-auto overscroll-contain" tabIndex={-1}>
        <div className="flex w-max min-w-full flex-col">
          {/* Day headers, sticky while the hours scroll. */}
          <div className="sticky top-0 z-20 hidden border-b border-border bg-background md:flex">
            <div className="sticky left-0 z-10 w-gutter shrink-0 bg-surface-muted md:w-24">
              <WeekTotal week={week} data={data} loading={loading} onOpenBudget={onOpenBudget} />
            </div>
            {dates.map((date, i) => (
              <DayHeader key={date} date={date} summary={days?.[i]} loading={loading} isToday={i === todayIndex} />
            ))}
          </div>

          <div className="relative flex">
            {/* Hour labels */}
            <div className="sticky left-0 z-10 w-gutter shrink-0 bg-background md:w-24" aria-hidden>
              {HOURS.map((h) => (
                <div key={h} data-hour className="relative h-hour">
                  {h > 0 ? (
                    <span className="absolute -top-2 right-3 text-xs text-muted">{String(h).padStart(2, "0")}:00</span>
                  ) : null}
                </div>
              ))}
            </div>

            {dates.map((date, i) => (
              <DayColumn
                key={date}
                date={date}
                shifts={shifts.filter((s) => shiftDay(s) === date)}
                loading={loading}
                isToday={i === todayIndex}
                hiddenOnPhone={i !== selected}
                onOpenShift={onOpenShift}
                onAssign={onAssign}
              />
            ))}

            {showNowLine ? (
              <div
                className="pointer-events-none absolute right-0 left-gutter z-10 h-px bg-warning md:left-24"
                style={{ top: pct(londonMinuteOfDay(now)) }}
              >
                <span className="absolute -top-0.75 -left-1 size-2 rounded-full bg-warning" />
                <span className="sr-only">Now</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {status === "success" && shifts.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 top-24 flex items-start justify-center p-4 md:top-40">
          <div className="pointer-events-auto flex max-w-xs flex-col items-center gap-2 rounded-lg bg-surface p-6 text-center shadow-drawer">
            <IconCalendarOff aria-hidden className="size-8 text-muted" />
            <h2 className="text-base font-bold text-foreground">No shifts this week</h2>
            <p className="text-sm text-muted">Plan the week by adding the first shift.</p>
            <Button variant="primary" onClick={onNewShift}>
              <IconPlus aria-hidden className="size-4" /> New shift
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function WeekTotal({
  week,
  data,
  loading,
  onOpenBudget,
  compact = false,
}: {
  week: string;
  data: WeekResponse | undefined;
  loading: boolean;
  onOpenBudget: () => void;
  compact?: boolean;
}) {
  const over = data ? data.totalCostCents > data.budgetCents : false;
  return (
    <div className={cn("flex h-full flex-col justify-center gap-0.5 px-2 py-2", compact && "min-w-14 rounded-sm bg-surface-muted px-1.5 py-1")}>
      <span className="text-2xs text-muted">W{isoWeek(week)}</span>
      {loading || !data ? (
        <Skeleton className="h-6 w-12" />
      ) : (
        <span className={cn("font-bold", compact ? "text-sm" : "text-xl", over ? "text-danger-text" : "text-foreground")}>
          <span className="sr-only">Week total </span>
          {formatMoneyCompact(data.totalCostCents)}
        </span>
      )}
      <button
        type="button"
        onClick={onOpenBudget}
        disabled={loading}
        className="inline-flex w-fit items-center gap-0.5 text-left text-2xs text-success-text underline underline-offset-2 hover:text-success-dark disabled:text-disabled"
      >
        Weekly budget <IconArrowNarrowRight aria-hidden className="size-3" />
      </button>
    </div>
  );
}

function DayHeader({ date, summary, loading, isToday }: { date: string; summary?: DaySummary; loading: boolean; isToday: boolean }) {
  return (
    <div
      className={cn("flex flex-1 flex-col gap-0.5 border-l border-border px-2 py-2 md:min-w-day", isToday && "bg-surface-muted")}
      aria-current={isToday ? "date" : undefined}
    >
      <span className="text-2xs text-muted uppercase">
        {formatWeekday(date)}
        {isToday ? <span className="sr-only"> (today)</span> : null}
      </span>
      <span className="text-2xl font-bold text-foreground">{dayOfMonth(date)}</span>
      {loading || !summary ? (
        <Skeleton className="h-3.5 w-16" />
      ) : (
        <span className="text-2xs text-foreground-secondary">
          {formatHours(summary.paidMinutes)} ·{" "}
          <span className={cn(summary.overBudget && "font-bold text-danger-text")}>
            {formatMoneyCompact(summary.costCents)}
            {summary.overBudget ? <span className="sr-only"> (over the day&apos;s budget)</span> : null}
          </span>
        </span>
      )}
    </div>
  );
}

function DayColumn({
  date,
  shifts,
  loading,
  isToday,
  hiddenOnPhone,
  onOpenShift,
  onAssign,
}: {
  date: string;
  shifts: Shift[];
  loading: boolean;
  isToday: boolean;
  hiddenOnPhone: boolean;
  onOpenShift: (id: string) => void;
  onAssign: (id: string) => void;
}) {
  const placed = useMemo(() => {
    const items = shifts.map((s) => ({ id: s.id, shift: s, ...gridPlacement(s) }));
    const lanes = layoutLanes(items, MIN_CARD_MINUTES);
    return items.map((item) => ({ ...item, ...lanes.get(item.id)! }));
  }, [shifts]);

  return (
    <section
      aria-label={formatLongDate(date)}
      className={cn(
        "relative flex-1 border-l border-border md:block md:min-w-day",
        hiddenOnPhone ? "hidden" : "block",
        isToday && "bg-surface-muted",
      )}
    >
      {HOURS.map((h) => (
        <div key={h} aria-hidden className="h-hour border-b border-border" />
      ))}
      <div className="absolute inset-0 mx-1">
        {loading ? (
          <LoadingCards date={date} />
        ) : (
          placed.map(({ shift, start, end, lane, lanes }) => (
            <ShiftCard
              key={shift.id}
              shift={shift}
              onOpen={() => onOpenShift(shift.id)}
              onAssign={() => onAssign(shift.id)}
              style={{
                top: pct(start),
                height: pct(Math.max(end - start, MIN_CARD_MINUTES)),
                left: `calc(${(lane / lanes) * 100}% + ${lane ? 2 : 0}px)`,
                width: `calc(${100 / lanes}% - ${lanes > 1 ? 2 : 0}px)`,
              }}
            />
          ))
        )}
      </div>
    </section>
  );
}

/** A few grey blocks, placed differently per day so it reads as a schedule. */
function LoadingCards({ date }: { date: string }) {
  const seed = Number(date.slice(8, 10));
  const blocks = [
    { start: (8 + (seed % 3)) * 60, length: 240 },
    { start: (13 + (seed % 2)) * 60, length: 300 },
  ];
  return (
    <>
      {blocks.map((b, i) => (
        <Skeleton
          key={i}
          className="absolute inset-x-0 rounded-lg"
          style={{ top: pct(b.start), height: pct(b.length) }}
        />
      ))}
    </>
  );
}
