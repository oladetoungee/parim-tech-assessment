"use client";

import { IconAlertTriangle, IconCalendarOff, IconPlus } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { NEW_SHIFT } from "../use-shifts-params";
import { useWeek } from "../queries";
import { WeekGrid } from "./week-grid";
import { WeekToolbar } from "./week-toolbar";

type WeekViewProps = {
  monday: string;
  today: string;
  currentMonday: string;
  onWeekChange: (monday: string) => void;
  onOpenShift: (id: string) => void;
};

export function WeekView({ monday, today, currentMonday, onWeekChange, onOpenShift }: WeekViewProps) {
  const week = useWeek(monday);
  const isEmpty = week.isSuccess && week.data.shifts.length === 0;

  return (
    <section
      aria-label="Week"
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-4xl bg-surface-secondary shadow-frame"
    >
      <WeekToolbar monday={monday} currentMonday={currentMonday} onWeekChange={onWeekChange} />
      <WeekGrid
        monday={monday}
        today={today}
        week={week.data}
        loading={week.isPending && !week.isError}
        onOpenShift={onOpenShift}
      />

      {week.isError && (
        <StateMessage
          icon={<IconAlertTriangle className="size-6 text-error-dark" />}
          title="We couldn't load this week"
          body={week.error.message}
          action={
            <Button onClick={() => week.refetch()} loading={week.isFetching}>
              Retry
            </Button>
          }
        />
      )}
      {isEmpty && (
        <StateMessage
          icon={<IconCalendarOff className="size-6 text-fg-subtitle" />}
          title="No shifts this week"
          body="Add a shift to start planning the week."
          action={
            <Button onClick={() => onOpenShift(NEW_SHIFT)}>
              Add a shift
              <IconPlus className="size-4" />
            </Button>
          }
        />
      )}
    </section>
  );
}

function StateMessage({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-40 bottom-0 flex items-center justify-center p-6">
      <div
        role={title.startsWith("We couldn't") ? "alert" : "status"}
        className="pointer-events-auto flex max-w-sm flex-col items-center gap-3 rounded-3xl bg-surface p-6 text-center shadow-xl"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-surface-tertiary">{icon}</span>
        <h2 className="text-t3 font-bold text-fg">{title}</h2>
        <p className="text-b2 text-fg-secondary">{body}</p>
        {action}
      </div>
    </div>
  );
}
