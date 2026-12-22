import { TriangleAlertIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getCategory } from "@/lib/schedule/categories";
import { monthDays } from "@/lib/schedule/dates";
import type { CategoryKey, Employee, Entry, Schedule } from "@/lib/schedule/types";
import { cn } from "@/lib/cn";
import { EntryDetails } from "./entry-popover";

const TEAM_STYLES = [
  { row: "bg-team-1-bg", text: "text-team-1" },
  { row: "bg-team-2-bg", text: "text-team-2" },
];

type ScheduleTableProps = {
  schedule: Schedule;
  visibleCategories: CategoryKey[];
  today: string;
  openEntryId: string | null;
  onOpenEntry: (id: string | null) => void;
  onAdd: (employeeId: string, date: string) => void;
  onEdit: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
};

export function ScheduleTable(props: ScheduleTableProps) {
  const { schedule, today } = props;
  const days = monthDays(schedule.month);
  const people = schedule.teams.reduce((count, team) => count + team.employees.length, 0);

  return (
    <div className="max-h-table overflow-auto rounded-sm border border-border bg-surface">
      <div className="w-max min-w-full">
        <div className="sticky top-0 z-20 flex border-b border-border bg-surface">
          <div className="sticky left-0 z-30 flex h-header w-name-col shrink-0 items-center gap-2.5 border-r border-border bg-surface px-5 shadow-name-col">
            <span className="text-sm font-bold text-foreground">Specialist Name</span>
            <span className="flex h-5.5 min-w-7.5 items-center justify-center rounded-pill border border-border px-2 text-xs font-bold text-subtle">
              {people}
            </span>
          </div>
          {days.map((day) => (
            <div key={day.date} className="flex h-header w-day shrink-0 items-center justify-center border-r border-border p-0.75">
              <div
                aria-current={day.date === today ? "date" : undefined}
                className={cn(
                  "flex size-full flex-col items-center justify-center rounded-sm",
                  day.date === today ? "bg-primary text-on-primary" : "text-foreground",
                )}
              >
                <span className="text-lg font-medium">{day.day}</span>
                <span className={cn("text-xs", day.date !== today && "text-subtle")}>{day.weekday}</span>
              </div>
            </div>
          ))}
        </div>

        {schedule.teams.map((team, index) => {
          const style = TEAM_STYLES[index % TEAM_STYLES.length];
          return (
            <section key={team.id} aria-label={team.name}>
              <div className={cn("flex h-team-row items-center border-b border-border", style.row)}>
                <h2 className={cn("sticky left-0 px-5 text-xs font-bold uppercase", style.text)}>{team.name}</h2>
              </div>
              {team.employees.map((employee) => (
                <EmployeeRow
                  key={employee.id}
                  {...props}
                  employee={employee}
                  days={days}
                  entries={schedule.entries.filter(
                    (entry) => entry.employeeId === employee.id && props.visibleCategories.includes(entry.category),
                  )}
                />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

type EmployeeRowProps = ScheduleTableProps & {
  employee: Employee;
  days: ReturnType<typeof monthDays>;
  entries: Entry[];
};

function EmployeeRow({ employee, days, entries, today, openEntryId, onOpenEntry, onAdd, onEdit, onDelete }: EmployeeRowProps) {
  const first = days[0].date;
  const last = days[days.length - 1].date;

  return (
    <div className="flex h-row border-b border-border">
      <div className="sticky left-0 z-10 flex w-name-col shrink-0 items-center gap-3.5 border-r border-border bg-surface px-5 shadow-name-col">
        <Avatar name={employee.name} src={employee.photoUrl} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="truncate text-sm text-ink" title={employee.name}>
            {employee.name}
          </p>
          <p className="truncate text-2xs text-handle">@{employee.handle}</p>
        </div>
        <Hours employee={employee} />
      </div>

      <div className="relative flex">
        {days.map((day) => (
          <button
            key={day.date}
            type="button"
            aria-label={`Add entry for ${employee.name} on ${day.date}`}
            onClick={() => onAdd(employee.id, day.date)}
            className={cn(
              "h-full w-day shrink-0 cursor-pointer border-r border-border hover:bg-border focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
              day.weekend ? "bg-weekend" : "bg-surface",
              day.date === today && "bg-primary/5",
            )}
          />
        ))}

        {entries.map((entry) => {
          const start = entry.startDate < first ? first : entry.startDate;
          const end = entry.endDate > last ? last : entry.endDate;
          if (start > end) return null;
          return (
            <EntryBar
              key={entry.id}
              entry={entry}
              employee={employee}
              offset={days.findIndex((day) => day.date === start)}
              length={days.findIndex((day) => day.date === end) - days.findIndex((day) => day.date === start) + 1}
              cutStart={entry.startDate < first}
              cutEnd={entry.endDate > last}
              open={openEntryId === entry.id}
              onOpenChange={(open) => onOpenEntry(open ? entry.id : null)}
              onEdit={() => onEdit(entry)}
              onDelete={() => onDelete(entry)}
            />
          );
        })}
      </div>
    </div>
  );
}

function Hours({ employee }: { employee: Employee }) {
  if (employee.contractedHours === null) {
    return <span className="shrink-0 text-2xs text-subtle">No contract</span>;
  }
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-1 text-xs",
        employee.overContract ? "font-bold text-danger" : "text-muted",
      )}
      title={employee.overContract ? "Over contracted hours" : undefined}
    >
      {employee.overContract ? <TriangleAlertIcon aria-label="Over contracted hours" className="size-3.5" /> : null}
      {employee.monthHours} / {employee.contractedHours}h
    </span>
  );
}

type EntryBarProps = {
  entry: Entry;
  employee: Employee;
  offset: number;
  length: number;
  cutStart: boolean;
  cutEnd: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
};

function EntryBar({ entry, employee, offset, length, cutStart, cutEnd, open, onOpenChange, onEdit, onDelete }: EntryBarProps) {
  const category = getCategory(entry.category);
  const half = entry.category === "morning" || entry.category === "evening";
  const position: CSSProperties = {
    left: `calc(var(--spacing-day) * ${offset} + ${cutStart ? 0 : 3}px)`,
    width: `calc(var(--spacing-day) * ${length} - ${(cutStart ? 0 : 3) + (cutEnd ? 0 : 3)}px)`,
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        aria-label={`${category.label}, ${employee.name}, ${entry.startDate} to ${entry.endDate}`}
        style={position}
        className={cn(
          "absolute flex cursor-pointer flex-col items-start overflow-hidden rounded-sm border px-1.5 text-left text-xs",
          "focus-visible:outline-2 focus-visible:outline-primary",
          category.className.bar,
          half ? "h-6.5 justify-center" : "top-1 h-13 pt-1.5",
          entry.category === "morning" && "top-1",
          entry.category === "evening" && "bottom-1",
          cutStart && "rounded-l-none border-l-0",
          cutEnd && "rounded-r-none border-r-0",
        )}
      >
        <span className={cn("truncate font-bold", category.className.text)}>{category.label}</span>
        {!half && category.time && length > 1 ? <span className="truncate text-muted">{category.time}</span> : null}
      </PopoverTrigger>
      <PopoverContent align="start">
        <EntryDetails entry={entry} employee={employee} onEdit={onEdit} onDelete={onDelete} />
      </PopoverContent>
    </Popover>
  );
}
