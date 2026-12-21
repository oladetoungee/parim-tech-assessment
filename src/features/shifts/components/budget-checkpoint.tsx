"use client";

import { IconReportMoney } from "@tabler/icons-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatHours, formatMoney, formatMoneyCompact } from "@/lib/format";
import type { MonthBudget } from "@/lib/schemas/api";

type BudgetCheckpointProps = {
  /** This shift's paid minutes and cost, when known. */
  durationMinutes: number | null;
  costCents: number | null;
  /** The month's spend once this shift is saved, when its cost is known. */
  monthEstimateCents: number | null;
  month?: MonthBudget;
  monthLoading: boolean;
};

/**
 * The dark card in the drawer: this shift's length and cost, and the month's
 * estimated spend with this shift against the monthly budget. It turns red
 * when that estimate is over budget. Going over never blocks a save.
 */
export function BudgetCheckpoint({ durationMinutes, costCents, monthEstimateCents, month, monthLoading }: BudgetCheckpointProps) {
  const spent = monthEstimateCents ?? month?.spentCents ?? 0;
  const over = month ? spent > month.budgetCents : false;
  const percent = month && month.budgetCents > 0 ? Math.round((spent / month.budgetCents) * 100) : 0;

  return (
    <section aria-labelledby="budget-checkpoint" className="flex flex-col rounded-3xl bg-surface-dark">
      <div className="flex flex-col gap-4 p-3">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-lg bg-surface-dark-base">
            <IconReportMoney className="size-4 text-fg-inverse" />
          </span>
          <h3 id="budget-checkpoint" className="text-t3 font-bold text-fg-inverse">
            Budget checkpoint
          </h3>
        </div>
        <dl className="flex gap-4 text-b2">
          <div className="flex flex-1 gap-1">
            <dt className="text-fg-inverse-secondary">Shift duration</dt>
            <dd className="font-bold text-fg-inverse">{durationMinutes === null ? "–" : formatHours(durationMinutes)}</dd>
          </div>
          <div className="flex flex-1 gap-1">
            <dt className="text-fg-inverse-secondary">Shift cost</dt>
            <dd className="font-bold text-fg-inverse">{costCents === null ? "–" : formatMoneyCompact(costCents)}</dd>
          </div>
        </dl>
      </div>

      <div className="px-2 pb-2">
        <div className="flex flex-col gap-3 rounded-2xl border border-surface-dark bg-surface-dark-base px-3 pt-3 pb-4">
          <div className="flex items-start gap-2">
            <p className="flex-1 text-b1 font-bold text-fg-inverse">This month estimation</p>
            <Popover>
              <PopoverTrigger className="text-b3 font-semibold text-success-light underline" disabled={!month}>
                Budget →
              </PopoverTrigger>
              {month && (
                <PopoverContent align="end" className="w-56">
                  <p className="text-b2 font-bold text-fg">Monthly budget</p>
                  <dl className="mt-2 grid grid-cols-2 gap-y-1 text-b3">
                    <dt className="text-fg-subtitle">Budget</dt>
                    <dd className="text-right font-bold text-fg">{formatMoney(month.budgetCents)}</dd>
                    <dt className="text-fg-subtitle">Spent so far</dt>
                    <dd className="text-right font-bold text-fg">{formatMoney(month.spentCents)}</dd>
                  </dl>
                </PopoverContent>
              )}
            </Popover>
          </div>

          {monthLoading || !month ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-1 w-full" />
              <Skeleton className="h-4 w-32" />
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div
                role="meter"
                aria-label="Month's spend against budget"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.min(percent, 100)}
                aria-valuetext={`${percent}% of the monthly budget`}
                className="h-1 overflow-hidden rounded-xs bg-surface-dark"
              >
                <div
                  className={cn("h-full rounded-xs", over ? "bg-error" : "bg-success")}
                  style={{ width: `${Math.min(percent, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                <p className="flex items-center gap-0.5">
                  <span className={cn("text-b1 font-bold", over ? "text-error" : "text-fg-inverse")}>
                    {formatMoney(spent)}
                  </span>
                  <span className="text-b4 text-fg-inverse-subtitle">/ {formatMoneyCompact(month.budgetCents)}</span>
                </p>
                <p className="text-b4 text-fg-inverse-subtitle">
                  {month.daysLeft} {month.daysLeft === 1 ? "day" : "days"} left
                </p>
                <p className={cn("text-b4 font-bold", over ? "text-error" : "text-success-light")}>{percent}%</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
