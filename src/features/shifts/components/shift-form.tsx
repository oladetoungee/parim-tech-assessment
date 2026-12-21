"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { IconCalendarDue, IconCheck, IconClockHour5, IconTrash } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { FieldError, FieldLabel, PickerInput, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { isApiError } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { formatHours, formatRelative, londonParts } from "@/lib/format";
import { estimateMonthSpend, shiftCostCents } from "@/lib/rules/budget";
import { resolveShiftTimes } from "@/lib/rules/time";
import type { Shift } from "@/lib/schemas/api";
import { NOTES_MAX, shiftFormSchema, type ShiftFormValues } from "@/lib/schemas/shift-form";
import { countCharacters } from "@/lib/text";
import { useMonthBudget, useSaveShift, useSites } from "../queries";
import { AssigneeCard, type AssigneeView } from "./assignee-card";
import { AssigneePicker } from "./assignee-picker";
import { BudgetCheckpoint } from "./budget-checkpoint";

type ShiftFormProps = {
  /** The saved shift when editing; missing for a new shift. */
  shift?: Shift;
  defaultValues: ShiftFormValues;
  /** The day to use for the month's budget before a start date is picked. */
  today: string;
  onSaved: () => void;
  /** Loads the shift again after someone else changed it. */
  onReload?: () => Promise<ShiftFormValues | undefined>;
};

type Banner = { message: string; reload?: boolean };

export function ShiftForm({ shift, defaultValues, today, onSaved, onReload }: ShiftFormProps) {
  const isEdit = !!shift;
  const form = useForm<ShiftFormValues>({
    resolver: zodResolver(shiftFormSchema),
    defaultValues,
    mode: "onChange",
  });
  const { register, control, handleSubmit, setValue, setError, reset, formState } = form;
  const { errors, isValid, isDirty, dirtyFields } = formState;
  const values = useWatch({ control }) as ShiftFormValues;

  const save = useSaveShift();
  const sites = useSites();
  const month = useMonthBudget(values.startDate || today);
  const { toast } = useToast();

  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [banner, setBanner] = useState<Banner | null>(null);
  const [conflictIds, setConflictIds] = useState<string[]>([]);
  const [people, setPeople] = useState<Record<string, AssigneeView>>(() =>
    Object.fromEntries((shift?.assignees ?? []).map((a) => [a.employeeId, { ...a }])),
  );

  const saving = save.isPending;
  const blockedByConflict = conflictIds.some((id) => values.assigneeIds.includes(id));
  const canPublish = isValid && (!isEdit || isDirty) && !blockedByConflict && !saving;

  // The same rules as the server, so the length and cost show while the manager types.
  const timing = resolveShiftTimes(values);
  const durationMinutes = timing.ok ? timing.paidMinutes : null;
  const costCents =
    durationMinutes === null
      ? null
      : shiftCostCents(
          values.assigneeIds.map((id) => people[id]?.rateCents ?? 0),
          durationMinutes,
        );
  // The month's estimate: its spend so far plus this shift, with an edited shift's old cost swapped out.
  const monthEstimateCents =
    month.data && costCents !== null
      ? estimateMonthSpend({
          spentCents: month.data.spentCents,
          newCostCents: costCents,
          previousCostCents: shift?.costCents,
          previousInSameMonth: !!shift && londonParts(shift.startsAt).date.slice(0, 7) === month.data.month,
        })
      : null;

  const searchStart = timing.ok ? timing.times.startsAt.toISOString() : undefined;
  const searchEnd = timing.ok ? timing.times.endsAt.toISOString() : undefined;
  const notesCount = countCharacters(values.notes);
  const selectedSite = sites.data?.find((site) => site.id === values.siteId);

  const setAssignees = (ids: string[]) => setValue("assigneeIds", ids, { shouldDirty: true, shouldValidate: true });

  const onSubmit = handleSubmit(async (submitted) => {
    setBanner(null);
    setConflictIds([]);
    try {
      const result = shift
        ? await save.mutateAsync({ kind: "update", id: shift.id, values: submitted })
        : await save.mutateAsync({ kind: "create", values: submitted, idempotencyKey });
      const title = isEdit ? "Shift re-published" : "Shift published";
      toast(
        result.overBudget
          ? { title, description: "This month is now over budget.", tone: "warning" }
          : { title, tone: "success" },
      );
      onSaved();
    } catch (error) {
      if (isApiError(error, "SCHEDULE_CONFLICT")) {
        setConflictIds(error.body.error.employeeIds ?? []);
        setBanner({ message: error.message });
      } else if (isApiError(error, "STALE_VERSION")) {
        setBanner({ message: error.message, reload: true });
      } else if (isApiError(error, "VALIDATION")) {
        for (const [field, message] of Object.entries(error.body.error.fields ?? {})) {
          setError(field as keyof ShiftFormValues, { message });
        }
        setBanner({ message: error.message });
      } else {
        setBanner({ message: error instanceof Error ? error.message : "Something went wrong." });
      }
    }
  });

  const reload = async () => {
    const fresh = await onReload?.();
    if (fresh) reset(fresh);
    setBanner(null);
  };

  return (
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
      <header className="sticky top-0 z-10 flex flex-col gap-2 border-b border-border bg-surface p-4">
        <div className="flex items-center gap-4">
          <div className="flex flex-1 flex-col gap-1">
            <DrawerTitle className="text-t3 font-bold text-fg">{isEdit ? "Shift details" : "New shift"}</DrawerTitle>
            <DrawerDescription className={cn("text-b3 text-fg-subtitle", !shift && "sr-only")}>
              {shift ? `Last edited ${formatRelative(shift.updatedAt)}` : "Pick a site, times and people, then publish."}
            </DrawerDescription>
          </div>
          {isEdit && (
            <Button variant="secondary" size="icon" disabled aria-label="Delete shift" title="Deleting a shift is not part of this build">
              <IconTrash className="size-4" />
            </Button>
          )}
          <Button type="submit" disabled={!canPublish} loading={saving}>
            {isEdit ? "Re-publish" : "Publish"}
            {!saving && <IconCheck className="size-4" />}
          </Button>
        </div>
        {banner && (
          <div role="alert" className="flex items-start gap-2 rounded-lg bg-error-tint px-3 py-2 text-b3 text-error-text">
            <p className="flex-1">{banner.message}</p>
            {banner.reload && (
              <button type="button" onClick={reload} className="font-bold underline">
                Reload
              </button>
            )}
          </div>
        )}
      </header>

      <fieldset disabled={saving} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
        <Section>
          <FieldLabel id="site-label">Site</FieldLabel>
          <Controller
            control={control}
            name="siteId"
            render={({ field }) => (
              <Select value={field.value || undefined} onValueChange={field.onChange} disabled={saving || !sites.data}>
                <SelectTrigger aria-labelledby="site-label" aria-invalid={!!errors.siteId} onBlur={field.onBlur}>
                  <SelectValue placeholder={sites.isError ? "Couldn't load the sites" : sites.data ? "Please select" : "Loading sites…"}>
                    {selectedSite && (
                      <span className="flex flex-col">
                        <span>{selectedSite.name}</span>
                        <span className="font-normal text-fg-secondary">{selectedSite.address}</span>
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {sites.data?.map((site) => (
                    <SelectItem key={site.id} value={site.id} description={site.address}>
                      {site.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {sites.isError && (
            <button type="button" onClick={() => sites.refetch()} className="self-start text-b3 font-bold text-error-text underline">
              Retry loading sites
            </button>
          )}
          <FieldError>{errors.siteId?.message}</FieldError>
        </Section>

        <Section className="gap-6">
          <div className="flex flex-col gap-1.5">
            <FieldLabel>Start</FieldLabel>
            <div className="flex gap-3">
              <PickerInput
                type="time"
                aria-label="Start time"
                invalid={!!errors.startTime}
                icon={<IconClockHour5 className="size-4" />}
                {...register("startTime")}
              />
              <PickerInput
                type="date"
                aria-label="Start date"
                invalid={!!errors.startDate}
                icon={<IconCalendarDue className="size-4" />}
                {...register("startDate")}
              />
            </div>
            <FieldError>{errors.startTime?.message ?? errors.startDate?.message}</FieldError>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <FieldLabel>End</FieldLabel>
              <Controller
                control={control}
                name="sameDay"
                render={({ field }) => (
                  <Checkbox
                    label="Same day"
                    checked={field.value}
                    onCheckedChange={(checked) => {
                      field.onChange(checked === true);
                      if (checked !== true && !values.endDate) setValue("endDate", values.startDate, { shouldValidate: true });
                    }}
                  />
                )}
              />
            </div>
            <div className="flex gap-3">
              <PickerInput
                type="time"
                aria-label="End time"
                invalid={!!errors.endTime}
                icon={<IconClockHour5 className="size-4" />}
                {...register("endTime")}
              />
              {values.sameDay ? (
                <PickerInput
                  type="date"
                  aria-label="End date"
                  value={values.startDate}
                  disabled
                  readOnly
                  icon={<IconCalendarDue className="size-4" />}
                />
              ) : (
                <PickerInput
                  type="date"
                  aria-label="End date"
                  invalid={!!errors.endDate}
                  icon={<IconCalendarDue className="size-4" />}
                  {...register("endDate")}
                />
              )}
            </div>
            <FieldError>{errors.endTime?.message ?? errors.endDate?.message}</FieldError>
          </div>

          <div className="flex flex-col gap-1.5">
            <Controller
              control={control}
              name="hasBreak"
              render={({ field }) => (
                <Checkbox
                  label="Break"
                  labelClassName="font-bold text-fg-subtitle"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
              )}
            />
            {values.hasBreak && (
              <>
                <div className="flex gap-3">
                  <PickerInput
                    type="time"
                    aria-label="Break start"
                    invalid={!!errors.breakStart}
                    icon={<IconClockHour5 className="size-4" />}
                    {...register("breakStart")}
                  />
                  <PickerInput
                    type="time"
                    aria-label="Break end"
                    invalid={!!errors.breakEnd}
                    icon={<IconClockHour5 className="size-4" />}
                    {...register("breakEnd")}
                  />
                </div>
                <FieldError>{errors.breakStart?.message ?? errors.breakEnd?.message}</FieldError>
              </>
            )}
            <p className="flex justify-end gap-1 text-b1">
              <span className="text-fg-subtitle">Est Duration</span>
              <b className="text-fg">{durationMinutes === null ? "-" : formatHours(durationMinutes)}</b>
            </p>
          </div>
        </Section>

        <Section className="gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-b2 leading-none font-bold text-fg-subtitle">
              Assignees{values.assigneeIds.length > 0 && ` (${values.assigneeIds.length})`}
            </h3>
            <Controller
              control={control}
              name="isOpen"
              render={({ field }) => (
                <Checkbox
                  label="Open Shift"
                  checked={field.value}
                  onCheckedChange={(checked) => {
                    field.onChange(checked === true);
                    // An open shift has nobody assigned.
                    if (checked === true) setAssignees([]);
                  }}
                />
              )}
            />
          </div>
          <AssigneePicker
            selectedIds={values.assigneeIds}
            start={searchStart}
            end={searchEnd}
            excludeShiftId={shift?.id}
            disabled={values.isOpen || saving}
            onPick={(employee) => {
              setPeople((all) => ({
                ...all,
                [employee.id]: {
                  employeeId: employee.id,
                  name: employee.name,
                  role: employee.role,
                  rateCents: employee.hourlyRateCents,
                  avatarUrl: employee.avatarUrl,
                  conflict: employee.conflict,
                },
              }));
              setAssignees([...values.assigneeIds, employee.id]);
            }}
          />
          {values.assigneeIds.length > 0 && (
            <ul aria-label="Assignees" className="flex flex-col gap-4">
              {values.assigneeIds.map((id) => {
                const person = people[id];
                if (!person) return null;
                return (
                  <AssigneeCard
                    key={id}
                    person={{ ...person, conflict: person.conflict || conflictIds.includes(id) }}
                    disabled={saving}
                    onRemove={() => setAssignees(values.assigneeIds.filter((x) => x !== id))}
                  />
                );
              })}
            </ul>
          )}
          <FieldError>{dirtyFields.assigneeIds || dirtyFields.isOpen ? errors.assigneeIds?.message : undefined}</FieldError>
        </Section>

        {!values.isOpen && values.assigneeIds.length > 0 && (
          <BudgetCheckpoint
            durationMinutes={durationMinutes}
            costCents={costCents}
            monthEstimateCents={monthEstimateCents}
            month={month.data}
            monthLoading={month.isPending}
          />
        )}

        <Section>
          <FieldLabel htmlFor="shift-notes">Notes</FieldLabel>
          <Textarea
            id="shift-notes"
            placeholder="(Optional)"
            className="h-notes"
            aria-invalid={!!errors.notes}
            aria-describedby="notes-count"
            {...register("notes")}
          />
          <p id="notes-count" className="flex justify-end text-b2">
            <b className={notesCount > NOTES_MAX ? "text-error-text" : "text-fg"}>{notesCount}</b>
            <span className="text-fg-subtitle">/{NOTES_MAX}</span>
          </p>
          <FieldError>{errors.notes?.message}</FieldError>
        </Section>
      </fieldset>
    </form>
  );
}

function Section({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("flex flex-col gap-2 rounded-3xl bg-tint p-4", className)}>{children}</section>;
}
