import { cn } from "@/lib/cn";
import { percentOf } from "@/lib/money";

/** A spend bar: teal under budget, coral over it. */
export function BudgetBar({
  spentCents,
  budgetCents,
  tone = "dark",
}: {
  spentCents: number;
  budgetCents: number;
  tone?: "dark" | "light";
}) {
  const percent = percentOf(spentCents, budgetCents);
  const over = spentCents > budgetCents;
  return (
    <div
      role="meter"
      aria-label="Budget used"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(percent, 100)}
      aria-valuetext={`${percent}% of the budget${over ? ", over budget" : ""}`}
      className={cn("h-1 w-full overflow-hidden rounded-xs", tone === "dark" ? "bg-ink-3" : "bg-surface-muted")}
    >
      <div
        className={cn("h-full rounded-xs", over ? "bg-danger-dark" : "bg-success")}
        style={{ width: `${Math.min(percent, 100)}%` }}
      />
    </div>
  );
}
