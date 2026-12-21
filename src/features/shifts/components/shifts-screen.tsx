"use client";

import { IconPlus } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { NEW_SHIFT, useShiftsParams } from "../use-shifts-params";
import { MockStateSwitcher } from "./mock-state-switcher";
import { ShiftDrawer } from "./shift-drawer";
import { WeekView } from "./week-view";

/** The weekly shift view. Reads its state from the URL. */
export function ShiftsScreen() {
  const params = useShiftsParams();

  return (
    <>
      <WeekView
        monday={params.monday}
        today={params.today}
        currentMonday={params.currentMonday}
        onWeekChange={params.setWeek}
        onOpenShift={params.openShift}
      />
      <Button
        size="fab"
        variant="accent"
        aria-label="New shift"
        className="absolute right-8 bottom-8 z-30"
        onClick={() => params.openShift(NEW_SHIFT)}
      >
        <IconPlus className="size-6" />
      </Button>
      <ShiftDrawer
        shiftId={params.shiftId}
        // A new shift starts today on the current week, or on the Monday of another week.
        defaultDate={params.isCurrentWeek ? params.today : params.monday}
        today={params.today}
        onClose={params.closeShift}
      />
      <MockStateSwitcher onChange={params.setMock} />
    </>
  );
}
