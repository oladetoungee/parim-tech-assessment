"use client";

import { IconAlertTriangle } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api-error";
import { newShiftValues, toFormValues } from "../form-values";
import { useShift } from "../queries";
import { NEW_SHIFT } from "../use-shifts-params";
import { ShiftForm } from "./shift-form";

type ShiftDrawerProps = {
  /** `new`, a shift id, or null when closed. */
  shiftId: string | null;
  /** The day a new shift starts on. */
  defaultDate: string;
  today: string;
  onClose: () => void;
};

export function ShiftDrawer({ shiftId, defaultDate, today, onClose }: ShiftDrawerProps) {
  const isNew = shiftId === NEW_SHIFT;

  return (
    <Drawer open={shiftId !== null} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent>
        {isNew ? (
          <ShiftForm key="new" defaultValues={newShiftValues(defaultDate)} today={today} onSaved={onClose} />
        ) : shiftId ? (
          <ExistingShift id={shiftId} today={today} onClose={onClose} />
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}

function ExistingShift({ id, today, onClose }: { id: string; today: string; onClose: () => void }) {
  const shift = useShift(id);

  if (shift.isPending && !shift.isError) return <DrawerSkeleton />;

  if (shift.isError) {
    const missing = isApiError(shift.error, "NOT_FOUND");
    return (
      <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-surface-tertiary">
          <IconAlertTriangle className="size-6 text-error-dark" />
        </span>
        <DrawerTitle className="text-t3 font-bold text-fg">
          {missing ? "This shift no longer exists" : "We couldn't load this shift"}
        </DrawerTitle>
        <DrawerDescription className="text-b2 text-fg-secondary">{shift.error.message}</DrawerDescription>
        {missing ? (
          <DrawerClose asChild>
            <Button variant="secondary">Close</Button>
          </DrawerClose>
        ) : (
          <Button onClick={() => shift.refetch()} loading={shift.isFetching}>
            Retry
          </Button>
        )}
      </div>
    );
  }

  return (
    <ShiftForm
      key={`${shift.data.id}:${shift.data.version}`}
      shift={shift.data}
      defaultValues={toFormValues(shift.data)}
      today={today}
      onSaved={onClose}
      onReload={async () => {
        const fresh = await shift.refetch();
        return fresh.data ? toFormValues(fresh.data) : undefined;
      }}
    />
  );
}

function DrawerSkeleton() {
  return (
    <div aria-busy className="flex flex-1 flex-col">
      <div className="flex items-center gap-4 border-b border-border p-4">
        <DrawerTitle className="sr-only">Loading shift</DrawerTitle>
        <DrawerDescription className="sr-only">The shift is loading.</DrawerDescription>
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-9 w-28 rounded-xl" />
      </div>
      <div className="flex flex-col gap-2 p-2">
        <Skeleton className="h-24 rounded-3xl" />
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-40 rounded-3xl" />
      </div>
    </div>
  );
}
