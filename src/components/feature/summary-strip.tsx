import { getCategory } from "@/lib/schedule/categories";
import { monthName } from "@/lib/schedule/dates";
import type { Schedule } from "@/lib/schedule/types";

export function SummaryStrip({ month, summary }: { month: string; summary: Schedule["summary"] }) {
  const parts = summary.byCategory.filter((part) => part.hours > 0);
  return (
    <section
      aria-label="Month summary"
      className="flex items-end gap-16 rounded-sm border border-border bg-surface px-7.5 pt-5 pb-3.5"
    >
      <div className="flex flex-1 flex-col gap-4">
        <h2 className="text-2xs font-normal text-foreground">Employee working time dashboard</h2>
        <div className="flex h-1.5 overflow-hidden rounded-full bg-track" role="img" aria-label={describe(parts)}>
          {parts.map((part) => (
            <span
              key={part.category}
              title={`${getCategory(part.category).label}: ${part.hours}h`}
              className={getCategory(part.category).className.dot}
              style={{ flexGrow: part.hours }}
            />
          ))}
          {summary.totalHours === 0 ? null : <span className="grow" />}
        </div>
      </div>
      <div className="flex flex-col">
        <p className="text-2xs text-foreground">
          Total for <span className="font-bold">{monthName(month)}</span>
        </p>
        <p className="text-stat text-ink">
          {summary.totalHours.toLocaleString("en-US")}
          <span className="text-lg">h</span>
        </p>
      </div>
    </section>
  );
}

function describe(parts: Schedule["summary"]["byCategory"]) {
  if (parts.length === 0) return "No hours booked";
  return parts.map((part) => `${getCategory(part.category).label} ${part.hours}h`).join(", ");
}
