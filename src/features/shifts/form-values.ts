import { londonParts } from "@/lib/format";
import type { Shift } from "@/lib/schemas/api";
import { emptyShiftForm, type ShiftFormValues } from "@/lib/schemas/shift-form";

/** Fills the drawer's form from a saved shift, reading its times in Europe/London. */
export function toFormValues(shift: Shift): ShiftFormValues {
  const start = londonParts(shift.startsAt);
  const end = londonParts(shift.endsAt);
  const hasBreak = !!shift.breakStart && !!shift.breakEnd;
  return {
    siteId: shift.siteId,
    startDate: start.date,
    startTime: start.time,
    sameDay: start.date === end.date,
    endDate: end.date,
    endTime: end.time,
    hasBreak,
    breakStart: hasBreak && shift.breakStart ? londonParts(shift.breakStart).time : "",
    breakEnd: hasBreak && shift.breakEnd ? londonParts(shift.breakEnd).time : "",
    isOpen: shift.isOpen,
    assigneeIds: shift.assignees.map((a) => a.employeeId),
    notes: shift.notes,
    version: shift.version,
  };
}

/** A new shift starts on the day the manager is looking at. */
export function newShiftValues(date: string): ShiftFormValues {
  return { ...emptyShiftForm, startDate: date };
}
