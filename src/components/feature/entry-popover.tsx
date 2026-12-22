import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CalendarIcon, PencilIcon, TrashIcon, UserIcon } from "@/components/ui/icons";
import { PopoverClose } from "@/components/ui/popover";
import { getCategory } from "@/lib/schedule/categories";
import { dateParts } from "@/lib/schedule/dates";
import type { Employee, Entry } from "@/lib/schedule/types";

type EntryDetailsProps = {
  entry: Entry;
  employee: Employee;
  onEdit: () => void;
  onDelete: () => void;
};

/** The body of the popover that opens from an entry bar. */
export function EntryDetails({ entry, employee, onEdit, onDelete }: EntryDetailsProps) {
  const category = getCategory(entry.category);
  const hours = category.kind === "time-off" ? "Time off" : `${category.hoursPerDay}h a day`;

  return (
    <div className="flex w-popover flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="flex items-center gap-2.5 text-base font-bold text-ink">
            <span aria-hidden="true" className={`size-2 rounded-full ${category.className.dot}`} />
            {category.label}
          </p>
          <p className="text-sm text-muted">{[category.time, hours].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon-sm" aria-label="Edit entry" onClick={onEdit}>
            <PencilIcon className="size-6" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Delete entry" onClick={onDelete}>
            <TrashIcon className="size-6" />
          </Button>
          <PopoverClose asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Close" className="text-ink">
              <XIcon className="size-6" />
            </Button>
          </PopoverClose>
        </div>
      </div>
      <p className="flex items-center gap-2.5 text-sm text-ink">
        <CalendarIcon className="size-6 text-icon" />
        <span>
          <DateText date={entry.startDate} />
          {entry.endDate !== entry.startDate ? (
            <>
              <span className="font-bold"> – </span>
              <DateText date={entry.endDate} />
            </>
          ) : null}
        </span>
      </p>
      <p className="flex items-center gap-3 text-sm font-bold text-ink">
        <UserIcon className="size-6 text-icon" />
        {employee.name}
      </p>
      {entry.note ? <p className="text-sm text-muted">{entry.note}</p> : null}
    </div>
  );
}

function DateText({ date }: { date: string }) {
  const { day, month, year } = dateParts(date);
  return (
    <>
      <span className="font-bold">{day}</span> {month} <span className="font-bold">{year}</span>
    </>
  );
}
