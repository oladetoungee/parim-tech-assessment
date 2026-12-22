"use client";

import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyState, ErrorState } from "@/components/states";
import { addMonths, formatDateLong, formatMonth, monthGrid, monthOf, todayLocal, WEEKDAYS } from "@/lib/dates";
import { formatEur } from "@/lib/money";
import type { Expense } from "@/lib/schemas/expense";
import { CATEGORIES } from "../categories";
import { useExpenseMonth } from "../queries";
import { CategoryIcon } from "./category-badge";

const VISIBLE_PER_DAY = 3;

export function ExpenseCalendar({ month, onMonthChange, onAdd, onEdit }: {
  month: string;
  onMonthChange: (month: string) => void;
  onAdd: (date?: string) => void;
  onEdit: (expense: Expense) => void;
}) {
  const query = useExpenseMonth(month);
  const today = todayLocal();
  const byDay = new Map<string, Expense[]>();
  for (const e of query.data ?? []) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  const total = (query.data ?? []).reduce((a, e) => a + e.amountCents, 0);

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon-sm" aria-label="Previous month" onClick={() => onMonthChange(addMonths(month, -1))}>
            <ChevronLeft />
          </Button>
          <h2 className="min-w-36 text-center font-semibold" aria-live="polite">
            {formatMonth(month)}
          </h2>
          <Button variant="outline" size="icon-sm" aria-label="Next month" onClick={() => onMonthChange(addMonths(month, 1))}>
            <ChevronRight />
          </Button>
          {month !== monthOf(today) && (
            <Button variant="ghost" size="sm" onClick={() => onMonthChange(monthOf(today))}>
              Today
            </Button>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Month total
          {query.isPending ? (
            <Skeleton className="inline-block h-4 w-16 align-middle" />
          ) : (
            <span className="font-semibold text-foreground tabular-nums">{formatEur(total)}</span>
          )}
        </div>
      </div>

      {query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : (
        <div className="relative">
          <div role="grid" aria-label={formatMonth(month)} aria-busy={query.isPending} className="text-sm">
            <div role="row" className="grid grid-cols-7 border-b bg-muted">
              {WEEKDAYS.map((d) => (
                <div role="columnheader" key={d} className="px-2 py-2 text-xs font-medium text-muted-foreground">
                  {d}
                </div>
              ))}
            </div>
            {monthGrid(month).map((week) => (
              <div role="row" key={week[0]!.date} className="grid grid-cols-7 border-b last:border-b-0">
                {week.map((day) => {
                  const items = byDay.get(day.date) ?? [];
                  const isToday = day.date === today;
                  return (
                    <div
                      role="gridcell"
                      key={day.date}
                      className={cn(
                        "group relative flex h-calendar-cell min-w-0 flex-col gap-1 border-r p-1.5 last:border-r-0",
                        !day.inMonth && "bg-muted",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                            isToday ? "bg-primary font-semibold text-primary-foreground" : day.inMonth ? "text-foreground" : "text-subtle-foreground",
                          )}
                        >
                          {day.day}
                        </span>
                        {day.inMonth && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-xs"
                                className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                                aria-label={`Add expense on ${formatDateLong(day.date)}`}
                                onClick={() => onAdd(day.date)}
                              >
                                <Plus />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Add expense</TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                      {query.isPending && day.inMonth ? (
                        <Skeleton className="h-5 w-full" />
                      ) : (
                        <DayEntries date={day.date} items={items} onEdit={onEdit} />
                      )}
                      {/* An empty day is a big target for adding an expense on that date. */}
                      {day.inMonth && !query.isPending && items.length === 0 && (
                        <button
                          type="button"
                          tabIndex={-1}
                          aria-hidden
                          className="absolute inset-x-0 top-8 bottom-0 cursor-pointer"
                          onClick={() => onAdd(day.date)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {!query.isPending && total === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <EmptyState
                className="pointer-events-auto rounded-lg border bg-card shadow-md"
                icon={CalendarDays}
                title={`Nothing spent in ${formatMonth(month)}`}
                description="Click any day to add an expense on that date."
                action={
                  <Button size="sm" onClick={() => onAdd()}>
                    <CalendarPlus /> Add expense
                  </Button>
                }
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DayEntries({ date, items, onEdit }: { date: string; items: Expense[]; onEdit: (e: Expense) => void }) {
  if (items.length === 0) return null;
  const visible = items.slice(0, VISIBLE_PER_DAY);
  const hidden = items.length - visible.length;
  return (
    <ul className="flex min-w-0 flex-col gap-0.5">
      {visible.map((e) => (
        <li key={e.id}>
          <EntryChip expense={e} onEdit={onEdit} />
        </li>
      ))}
      {hidden > 0 && (
        <li>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="w-full rounded-sm px-1 text-left text-xs font-medium text-accent-foreground hover:bg-accent"
              >
                +{hidden} more
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-2">
              <p className="px-1 pb-2 text-xs font-medium text-muted-foreground">{formatDateLong(date)}</p>
              <ul className="flex flex-col gap-0.5">
                {items.map((e) => (
                  <li key={e.id}>
                    <EntryChip expense={e} onEdit={onEdit} />
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        </li>
      )}
    </ul>
  );
}

function EntryChip({ expense, onEdit }: { expense: Expense; onEdit: (e: Expense) => void }) {
  const label = expense.description ?? CATEGORIES[expense.category].label;
  return (
    <button
      type="button"
      onClick={() => onEdit(expense)}
      className="flex w-full min-w-0 items-center gap-1 rounded-sm px-1 py-0.5 text-left text-xs hover:bg-muted"
      aria-label={`${label}, ${formatEur(expense.amountCents)}. Edit`}
    >
      <CategoryIcon category={expense.category} size="sm" className="size-4 [&_svg]:size-2.5" />
      <span className="hidden min-w-0 flex-1 truncate lg:inline">{label}</span>
      <span className="ml-auto shrink-0 font-medium tabular-nums">{formatEur(expense.amountCents)}</span>
    </button>
  );
}

export function ExpenseCalendarSkeleton() {
  return <Skeleton className="h-96 w-full rounded-lg" />;
}
