"use client";

import { IconAlertCircle, IconArrowNarrowLeft, IconRefresh } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { ApiError, type SaveShiftResponse, type Shift } from "@/lib/schemas/api";
import type { ShiftInput } from "@/lib/schemas/shift";
import { formatLongDate, londonDate, londonTime, weekDates } from "@/lib/time";
import { useShift } from "../api/queries";
import { shiftTimeLabel } from "./shift-card";
import { ShiftForm } from "./shift-form";

/** A saved shift as the form's values. */
export function shiftToInput(shift: Shift): ShiftInput {
  return {
    siteId: shift.siteId,
    startDate: londonDate(shift.startsAt),
    startTime: londonTime(shift.startsAt),
    endDate: londonDate(shift.endsAt),
    endTime: londonTime(shift.endsAt),
    hasBreak: !!shift.breakStart,
    breakStart: shift.breakStart ? londonTime(shift.breakStart) : "",
    breakEnd: shift.breakEnd ? londonTime(shift.breakEnd) : "",
    isOpen: shift.isOpen,
    assigneeIds: shift.assignees.map((a) => a.employeeId),
    notes: shift.notes,
  };
}

/** A new shift starts today if today is in the week on screen, or on its Monday. */
export function newShiftInput(week: string, today: string): ShiftInput {
  const date = weekDates(week).includes(today) ? today : week;
  return {
    siteId: "",
    startDate: date,
    startTime: "",
    endDate: date,
    endTime: "",
    hasBreak: false,
    breakStart: "",
    breakEnd: "",
    isOpen: false,
    assigneeIds: [],
    notes: "",
  };
}

export function ShiftDrawer({
  shiftParam,
  week,
  focusAssignees,
  onClose,
}: {
  /** "new", a shift id, or null when closed. */
  shiftParam: string | null;
  week: string;
  focusAssignees: boolean;
  onClose: () => void;
}) {
  const toast = useToast();

  const onSaved = ({ shift, overBudget }: SaveShiftResponse, mode: "create" | "edit") => {
    const what = `${shiftTimeLabel(shift)}, ${formatLongDate(londonDate(shift.startsAt))}`;
    const verb = mode === "create" ? "published" : "updated";
    toast(
      overBudget
        ? { tone: "warning", title: `Shift ${verb}, over budget`, description: `${what}. It's saved, and the budget is now over.` }
        : { title: `Shift ${verb}`, description: what },
    );
    onClose();
  };

  return (
    <Drawer open={!!shiftParam} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent
        // The form puts focus where it's useful.
        onOpenAutoFocus={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => {
          // Escape in an open assignee list closes the list, not the drawer.
          if ((e.target as Element | null)?.closest?.("[data-combobox-open]")) e.preventDefault();
        }}
      >
        {shiftParam === "new" ? (
          <ShiftForm
            key={`new-${week}`}
            mode="create"
            defaults={newShiftInput(week, londonDate(new Date()))}
            onClose={onClose}
            onSaved={onSaved}
            onReload={() => {}}
          />
        ) : shiftParam ? (
          <EditShift id={shiftParam} focusAssignees={focusAssignees} onClose={onClose} onSaved={onSaved} />
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}

function EditShift({
  id,
  focusAssignees,
  onClose,
  onSaved,
}: {
  id: string;
  focusAssignees: boolean;
  onClose: () => void;
  onSaved: (result: SaveShiftResponse, mode: "create" | "edit") => void;
}) {
  const query = useShift(id);

  if (query.isSuccess) {
    const { shift } = query.data;
    return (
      <ShiftForm
        // A reload after someone else's edit starts the form again from their version.
        key={`${shift.id}-${shift.version}`}
        mode="edit"
        shift={shift}
        defaults={shiftToInput(shift)}
        focusAssignees={focusAssignees}
        onClose={onClose}
        onSaved={onSaved}
        onReload={() => void query.refetch()}
      />
    );
  }

  const notFound = query.error instanceof ApiError && query.error.code === "NOT_FOUND";

  return (
    <div className="flex flex-1 flex-col" aria-busy={query.isPending || undefined}>
      <header className="flex items-center gap-3 border-b border-border p-4">
        <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose} className="-ml-2" autoFocus>
          <IconArrowNarrowLeft aria-hidden className="size-6" />
        </Button>
        <DrawerTitle className="text-lg font-bold text-foreground">Shift details</DrawerTitle>
        <DrawerDescription className="sr-only">
          {query.isPending ? "Loading the shift" : "The shift couldn't be loaded"}
        </DrawerDescription>
      </header>
      {query.isPending ? (
        <div className="flex flex-col gap-2 p-2" role="status">
          <span className="sr-only">Loading the shift</span>
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      ) : (
        <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <IconAlertCircle aria-hidden className="size-10 text-danger" />
          <h2 className="text-base font-bold text-foreground">
            {notFound ? "This shift doesn't exist any more" : "This shift couldn't be loaded"}
          </h2>
          <p className="text-sm text-muted">
            {notFound ? "It may have been removed. Close this and pick another shift." : query.error?.message}
          </p>
          {notFound ? (
            <Button onClick={onClose}>Close</Button>
          ) : (
            <Button variant="primary" onClick={() => query.refetch()} loading={query.isFetching}>
              <IconRefresh aria-hidden className="size-4" /> Retry
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
