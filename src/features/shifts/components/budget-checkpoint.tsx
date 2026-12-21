import { IconReportMoney } from "@tabler/icons-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatMoney, formatMoneyExact, percentOf } from "@/lib/money";
import { daysLeftInMonth, formatHours } from "@/lib/time";
import { BudgetBar } from "./budget-bar";

/**
 * This shift's length and cost, and the month's estimated spend with it saved,
 * against the monthly budget. Turns red when the estimate is over.
 */
export function BudgetCheckpoint({
  paidMinutes,
  costCents,
  estimateCents,
  budgetCents,
  month,
  today,
  loading,
}: {
  paidMinutes: number | null;
  costCents: number | null;
  estimateCents: number | null;
  budgetCents: number | null;
  month: string | null;
  today: string | null;
  loading: boolean;
}) {
  const ready = estimateCents !== null && budgetCents !== null;
  const over = ready && estimateCents > budgetCents;
  const daysLeft = month && today ? daysLeftInMonth(today, month) : null;

  return (
    <section
      aria-labelledby="budget-checkpoint-title"
      className={cn("rounded-xl bg-ink-3 text-inverse", over && "ring-2 ring-danger-dark")}
    >
      <div className="flex flex-col gap-4 p-3">
        <h2 id="budget-checkpoint-title" className="flex items-center gap-2 text-lg font-bold">
          <IconReportMoney aria-hidden className="size-6" /> Budget checkpoint
        </h2>
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <div className="flex flex-1 gap-2">
            <dt className="text-inverse-secondary">Shift duration</dt>
            <dd className="font-bold">{paidMinutes === null ? "-" : formatHours(paidMinutes)}</dd>
          </div>
          <div className="flex flex-1 gap-2">
            <dt className="text-inverse-secondary">Shift cost</dt>
            <dd className="font-bold">{costCents === null ? "-" : formatMoney(costCents)}</dd>
          </div>
        </dl>
      </div>
      <div className="px-2 pb-2">
        <div className="flex flex-col gap-3 rounded-lg border border-ink-3 bg-ink p-3 pb-4">
          <h3 className="text-base font-bold">This month estimation</h3>
          {loading || !ready ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-1 bg-ink-3" />
              <Skeleton className="h-6 w-32 bg-ink-3" />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <BudgetBar spentCents={estimateCents} budgetCents={budgetCents} />
              <p className="flex items-center justify-between gap-2">
                <span>
                  <span className={cn("text-base font-bold", over ? "text-danger" : "text-success-light")}>
                    {formatMoneyExact(estimateCents)}
                  </span>
                  <span className="text-2xs text-inverse-muted"> / {formatMoney(budgetCents)}</span>
                </span>
                {daysLeft !== null ? (
                  <span className="text-2xs text-inverse-muted">
                    {daysLeft} {daysLeft === 1 ? "day" : "days"} left
                  </span>
                ) : null}
                <span className={cn("text-2xs font-bold", over ? "text-danger" : "text-success-light")}>
                  {percentOf(estimateCents, budgetCents)}%
                </span>
              </p>
              {over ? (
                <p className="text-xs text-danger-light">Over the monthly budget. You can still publish.</p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
