"use client";

import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import { formatMoney, percentOf } from "@/lib/money";
import type { WeekResponse } from "@/lib/schemas/api";
import { formatHours, formatLongDate, formatWeekRange } from "@/lib/time";
import { BudgetBar } from "./budget-bar";

/** The week's spend against the weekly budget, day by day. */
export function BudgetDialog({
  open,
  onOpenChange,
  week,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  week: string;
  data: WeekResponse | undefined;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Weekly budget" description={formatWeekRange(week)}>
      {data ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <p className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold text-foreground">{formatMoney(data.totalCostCents)}</span>
              <span className="text-sm text-muted">of {formatMoney(data.budgetCents)}</span>
            </p>
            <BudgetBar spentCents={data.totalCostCents} budgetCents={data.budgetCents} tone="light" />
            <p className="text-xs text-muted">
              {percentOf(data.totalCostCents, data.budgetCents)}% used. Each day&apos;s share is{" "}
              {formatMoney(data.days[0].budgetCents)}.
            </p>
          </div>
          <table className="w-full text-sm">
            <caption className="sr-only">Spend by day</caption>
            <thead>
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="py-2 font-bold">Day</th>
                <th scope="col" className="py-2 text-right font-bold">Hours</th>
                <th scope="col" className="py-2 text-right font-bold">Cost</th>
              </tr>
            </thead>
            <tbody>
              {data.days.map((d) => (
                <tr key={d.date} className="border-t border-border">
                  <th scope="row" className="py-2 text-left font-semibold text-foreground">{formatLongDate(d.date)}</th>
                  <td className="py-2 text-right text-foreground-secondary">{formatHours(d.paidMinutes)}</td>
                  <td className={cn("py-2 text-right font-semibold", d.overBudget ? "text-danger-text" : "text-foreground")}>
                    {formatMoney(d.costCents)}
                    {d.overBudget ? <span className="block text-2xs font-normal">over the day&apos;s share</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted">The week is still loading.</p>
      )}
    </Dialog>
  );
}
