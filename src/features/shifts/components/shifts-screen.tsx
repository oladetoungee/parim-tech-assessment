"use client";

import { IconPlus } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { NEW_SHIFT, useShiftsParams } from "../use-shifts-params";
import { MockStateSwitcher } from "./mock-state-switcher";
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
        variant="primary"
        aria-label="New shift"
        className="absolute right-8 bottom-8 z-30 bg-success hover:bg-success-dark"
        onClick={() => params.openShift(NEW_SHIFT)}
      >
        <IconPlus className="size-6" />
      </Button>
      <MockStateSwitcher onChange={params.setMock} />
    </>
  );
}
