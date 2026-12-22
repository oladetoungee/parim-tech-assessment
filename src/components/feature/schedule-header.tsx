import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/toggle-group";
import { MONTHS, monthName, monthYear, shiftMonth, withMonthIndex } from "@/lib/schedule/dates";

type ScheduleHeaderProps = {
  month: string;
  onMonthChange: (month: string) => void;
};

export function ScheduleHeader({ month, onMonthChange }: ScheduleHeaderProps) {
  return (
    <header className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <h1 className="flex gap-4 text-title font-bold text-ink">
          <span>{monthName(month)}</span>
          <span>{monthYear(month)}</span>
        </h1>
        <div className="flex gap-4">
          <Button size="icon" aria-label="Previous month" onClick={() => onMonthChange(shiftMonth(month, -1))}>
            <ArrowLeftIcon className="size-5 text-ink" />
          </Button>
          <Button size="icon" aria-label="Next month" onClick={() => onMonthChange(shiftMonth(month, 1))}>
            <ArrowRightIcon className="size-5 text-ink" />
          </Button>
        </div>
      </div>
      <Segmented
        aria-label="Month"
        value={month}
        onValueChange={onMonthChange}
        options={MONTHS.map((name, index) => ({ value: withMonthIndex(month, index), label: name }))}
      />
    </header>
  );
}
