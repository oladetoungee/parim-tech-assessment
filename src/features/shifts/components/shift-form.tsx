"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { IconAlertCircle, IconArrowNarrowLeft, IconCheck, IconCircleXFilled, IconRefresh } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { FieldError, Label } from "@/components/ui/field";
import { DateInput, Textarea, TimeInput } from "@/components/ui/input";
import { Select, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import { ApiError, type AssigneeStatus, type Role, type SaveShiftResponse, type Shift } from "@/lib/schemas/api";
import { shiftInputSchema, type ShiftInput } from "@/lib/schemas/shift";
import {
  countCharacters,
  estimateMonthCents,
  NOTES_MAX,
  paidMinutes,
  resolveShiftTimes,
  shiftCostCents,
} from "@/lib/shift-rules";
import { formatHours, formatRelative, isDateString, londonDate } from "@/lib/time";
import { useEmployeeSearch, useMonthBudget, useSaveShift, useSites } from "../api/queries";
import { AssigneePicker } from "./assignee-picker";
import { BudgetCheckpoint } from "./budget-checkpoint";

type Person = { name: string; role: Role; avatarUrl: string | null; rateCents: number; status?: AssigneeStatus };

type ServerProblem = { message: string; kind: "conflict" | "stale" | "other" };

export type ShiftFormProps = {
  mode: "create" | "edit";
  defaults: ShiftInput;
  shift?: Shift;
  /** Put focus in the assignee search on open (the card's "Assign" button). */
  focusAssignees?: boolean;
  onClose: () => void;
  onSaved: (result: SaveShiftResponse, mode: "create" | "edit") => void;
  onReload: () => void;
};

function Section({ children, className, ...props }: React.ComponentProps<"section">) {
  return (
    <section className={cn("flex flex-col rounded-xl bg-tint p-4", className)} {...props}>
      {children}
    </section>
  );
}

export function ShiftForm({ mode, defaults, shift, focusAssignees, onClose, onSaved, onReload }: ShiftFormProps) {
  const form = useForm<ShiftInput>({
    resolver: zodResolver(shiftInputSchema),
    defaultValues: defaults,
    mode: "onChange",
  });
  const { control, register, setValue, formState, getFieldState, handleSubmit, setError } = form;
  const values = useWatch({ control }) as ShiftInput;

  const [sameDay, setSameDay] = useState(defaults.endDate === defaults.startDate);
  const [people, setPeople] = useState<Record<string, Person>>(() =>
    Object.fromEntries(
      (shift?.assignees ?? []).map((a) => [
        a.employeeId,
        { name: a.name, role: a.role, avatarUrl: a.avatarUrl, rateCents: a.rateCents, status: a.status },
      ]),
    ),
  );
  const [problem, setProblem] = useState<ServerProblem | null>(null);
  const [serverConflicts, setServerConflicts] = useState<{ key: string; ids: string[] } | null>(null);

  const save = useSaveShift();
  const saving = save.isPending;
  const idempotencyKey = useRef<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // "Assign" on an open shift means it won't be open any more.
    if (focusAssignees && defaults.isOpen) setValue("isOpen", false, { shouldDirty: true, shouldValidate: true });
    // Wait a frame so the search is enabled before it takes focus.
    const frame = requestAnimationFrame(() => {
      // The site Select's trigger is the button with id "site".
      const target = focusAssignees
        ? searchRef.current
        : mode === "create"
          ? document.getElementById("site")
          : closeRef.current;
      target?.focus();
      if (document.activeElement !== target) closeRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Times, cost and the month's estimate, worked out as the form changes.
  const times = useMemo(() => resolveShiftTimes(values), [values]);
  const window = times.ok ? { start: times.times.startsAt.toISOString(), end: times.times.endsAt.toISOString() } : null;
  const paid = times.ok ? paidMinutes(times.times) : null;
  const cost = paid === null ? null : shiftCostCents(paid, values.assigneeIds.map((id) => people[id]?.rateCents ?? 0));
  const budgetDate = isDateString(values.startDate) ? values.startDate : null;
  const month = useMonthBudget(budgetDate);
  const estimate =
    month.data && cost !== null
      ? estimateMonthCents({
          month: month.data.month,
          spentCents: month.data.spentCents,
          newCostCents: cost,
          previous: shift ? { startsAt: shift.startsAt, costCents: shift.costCents } : null,
        })
      : null;

  // Who would clash, from a live search over everyone at these times.
  const everyone = useEmployeeSearch({ q: "", start: window?.start, end: window?.end, excludeShiftId: shift?.id }, !!window);
  const conflictKey = JSON.stringify([window, values.assigneeIds]);
  const conflictIds = new Set([
    ...(everyone.data?.employees.filter((e) => e.conflict).map((e) => e.id) ?? []),
    ...(serverConflicts?.key === conflictKey ? serverConflicts.ids : []),
  ]);
  const blockedByConflict = serverConflicts?.key === conflictKey;
  const visibleProblem = problem?.kind === "conflict" && !blockedByConflict ? null : problem;

  /** Shows a field's error once the person has touched it, or after a save attempt. */
  const errorFor = (name: FieldPath<ShiftInput>) => {
    const state = getFieldState(name, formState);
    return state.error && (state.isTouched || state.isDirty || formState.isSubmitted || state.error.type === "server")
      ? state.error.message
      : undefined;
  };

  const onSubmit = handleSubmit(async (input) => {
    setProblem(null);
    try {
      const result =
        mode === "create"
          ? await save.mutateAsync({
              mode: "create",
              input,
              idempotencyKey: (idempotencyKey.current ??= crypto.randomUUID()),
            })
          : await save.mutateAsync({ mode: "update", id: shift!.id, input: { ...input, version: shift!.version } });
      onSaved(result, mode);
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setProblem({ kind: "other", message: "Something went wrong. Check your connection and try again." });
        return;
      }
      if (error.code === "SCHEDULE_CONFLICT") {
        setServerConflicts({ key: conflictKey, ids: error.body.conflicts?.map((c) => c.employeeId) ?? [] });
        setProblem({ kind: "conflict", message: error.message });
      } else if (error.code === "STALE_VERSION") {
        setProblem({ kind: "stale", message: `${error.message}. Reload it to see their changes.` });
      } else {
        for (const [field, message] of Object.entries(error.body.fields ?? {})) {
          setError(field as FieldPath<ShiftInput>, { type: "server", message });
        }
        setProblem({ kind: "other", message: error.message });
      }
    }
  });

  const canPublish = formState.isValid && !blockedByConflict && (mode === "create" || formState.isDirty);
  const sites = useSites();
  const notesCount = countCharacters(values.notes ?? "");
  const assigned = values.assigneeIds ?? [];

  const addPerson = (p: { id: string; name: string; role: Role; avatarUrl: string | null; hourlyRateCents: number }) => {
    setPeople((all) => ({ ...all, [p.id]: all[p.id] ?? { ...p, rateCents: p.hourlyRateCents } }));
    setValue("assigneeIds", [...assigned, p.id], { shouldDirty: true, shouldTouch: true, shouldValidate: true });
  };
  const removePerson = (id: string) =>
    setValue(
      "assigneeIds",
      assigned.filter((x) => x !== id),
      { shouldDirty: true, shouldTouch: true, shouldValidate: true },
    );

  const endError = errorFor("endTime");
  const assigneeError = getFieldState("assigneeIds", formState).error?.message;
  const assigneeErrorShown = errorFor("assigneeIds");

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col" aria-busy={saving || undefined}>
      <header className="flex items-center gap-3 border-b border-border p-4">
        <Button ref={closeRef} variant="ghost" size="icon" aria-label="Close" onClick={onClose} className="-ml-2">
          <IconArrowNarrowLeft aria-hidden className="size-6" />
        </Button>
        <div className="min-w-0 flex-1">
          <DrawerTitle className="truncate text-lg font-bold text-foreground">
            {mode === "create" ? "New shift" : "Shift details"}
          </DrawerTitle>
          <DrawerDescription className={cn("text-xs text-muted", mode === "create" && "sr-only")}>
            {shift ? `Last edited ${formatRelative(shift.updatedAt, new Date())}` : "Fill in the shift, then publish it."}
          </DrawerDescription>
        </div>
        <Button type="submit" variant="primary" disabled={!canPublish} loading={saving}>
          {saving ? (mode === "create" ? "Publishing" : "Re-publishing") : mode === "create" ? "Publish" : "Re-publish"}
          {saving ? null : <IconCheck aria-hidden className="size-4" />}
        </Button>
      </header>

      {visibleProblem ? (
        <div role="alert" className="flex items-start gap-2 border-b border-danger-tint-strong bg-danger-tint px-4 py-3 text-sm text-danger-text">
          <IconAlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p className="flex-1">{visibleProblem.message}</p>
          {visibleProblem.kind === "stale" ? (
            <Button size="sm" variant="secondary" onClick={onReload}>
              <IconRefresh aria-hidden className="size-3.5" /> Reload
            </Button>
          ) : null}
        </div>
      ) : null}

      <fieldset disabled={saving} className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
        <legend className="sr-only">Shift</legend>

        <Section className="gap-2">
          <Label id="site-label" htmlFor="site">Site</Label>
          <Controller
            control={control}
            name="siteId"
            render={({ field }) => (
              <Select
                id="site"
                value={field.value || undefined}
                onValueChange={(v) => field.onChange(v)}
                onOpenChange={(open) => !open && field.onBlur()}
                disabled={saving}
                placeholder={sites.isPending ? "Loading sites" : sites.isError ? "Sites couldn't load" : "Please select"}
                invalid={!!errorFor("siteId")}
                describedBy={errorFor("siteId") ? "site-error" : undefined}
                triggerClassName="min-h-14"
                valueLabel={field.value && !sites.data ? (sites.isError ? "Site couldn't load" : "Loading site") : undefined}
              >
                {(sites.data?.sites ?? []).map((s) => (
                  <SelectItem key={s.id} value={s.id} textValue={s.name}>
                    <span className="flex flex-col">
                      <span>{s.name}</span>
                      <span className="text-xs font-normal text-muted">{s.address}</span>
                    </span>
                  </SelectItem>
                ))}
              </Select>
            )}
          />
          {sites.isError ? (
            <p className="flex items-center gap-2 text-xs text-danger-text">
              Sites couldn&apos;t load.
              <Button size="sm" variant="chip" onClick={() => sites.refetch()}>
                Retry
              </Button>
            </p>
          ) : null}
          <FieldError id="site-error">{errorFor("siteId")}</FieldError>
        </Section>

        <Section className="gap-6">
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-bold text-muted">Start</legend>
            <div className="grid grid-cols-2 gap-3">
              <TimeInput
                aria-label="Start time"
                aria-invalid={!!errorFor("startTime") || undefined}
                aria-describedby="start-error"
                {...register("startTime")}
              />
              <DateInput
                aria-label="Start date"
                aria-invalid={!!errorFor("startDate") || undefined}
                aria-describedby="start-error"
                {...register("startDate", {
                  onChange: (e) => {
                    if (sameDay) setValue("endDate", e.target.value, { shouldValidate: true, shouldDirty: true });
                  },
                })}
              />
            </div>
            <FieldError id="start-error">{errorFor("startTime") ?? errorFor("startDate")}</FieldError>
          </fieldset>

          <fieldset className="flex flex-col gap-1.5">
            <legend className="sr-only">End</legend>
            <div className="mb-1.5 flex items-center justify-between">
              <span aria-hidden className="text-sm font-bold text-muted">End</span>
              <Checkbox
                label="Same day"
                checked={sameDay}
                onCheckedChange={(checked) => {
                  const on = checked === true;
                  setSameDay(on);
                  if (on) setValue("endDate", values.startDate, { shouldValidate: true, shouldDirty: true });
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <TimeInput
                aria-label="End time"
                aria-invalid={!!endError || undefined}
                aria-describedby="end-error"
                {...register("endTime")}
              />
              <DateInput
                aria-label="End date"
                readOnly={sameDay}
                aria-disabled={sameDay || undefined}
                aria-invalid={!!errorFor("endDate") || undefined}
                aria-describedby="end-error"
                className={cn(sameDay && "pointer-events-none bg-surface-muted text-disabled")}
                tabIndex={sameDay ? -1 : undefined}
                {...register("endDate")}
              />
            </div>
            <FieldError id="end-error">
              {endError
                ? endError === "End must be after the start" && sameDay
                  ? `${endError}. For an overnight shift, untick Same day.`
                  : endError
                : errorFor("endDate")}
            </FieldError>
          </fieldset>

          <div className="flex flex-col gap-3">
            <Controller
              control={control}
              name="hasBreak"
              render={({ field }) => (
                <Checkbox
                  label="Break"
                  labelClassName="font-bold text-muted"
                  checked={field.value}
                  onCheckedChange={(checked) => {
                    field.onChange(checked === true);
                    if (checked !== true) {
                      setValue("breakStart", "", { shouldValidate: true });
                      setValue("breakEnd", "", { shouldValidate: true });
                    }
                  }}
                />
              )}
            />
            {values.hasBreak ? (
              <fieldset className="flex flex-col gap-1.5">
                <legend className="sr-only">Break</legend>
                <div className="grid grid-cols-2 gap-3">
                  <TimeInput
                    aria-label="Break start"
                    aria-invalid={!!errorFor("breakStart") || undefined}
                    aria-describedby="break-error"
                    {...register("breakStart")}
                  />
                  <TimeInput
                    aria-label="Break end"
                    aria-invalid={!!errorFor("breakEnd") || undefined}
                    aria-describedby="break-error"
                    {...register("breakEnd")}
                  />
                </div>
                <FieldError id="break-error">{errorFor("breakStart") ?? errorFor("breakEnd")}</FieldError>
              </fieldset>
            ) : null}
          </div>

          <p className="text-right text-base text-foreground-secondary" aria-live="polite">
            Est Duration <span className="font-bold text-foreground">{paid === null ? "-" : formatHours(paid)}</span>
          </p>
        </Section>

        <Section className="gap-4" aria-labelledby="assignees-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="assignees-title" className="text-sm font-bold text-muted">
              Assignees{assigned.length ? ` (${assigned.length})` : ""}
            </h2>
            <Controller
              control={control}
              name="isOpen"
              render={({ field }) => (
                <Checkbox
                  label="Open shift"
                  checked={field.value}
                  onCheckedChange={(checked) => {
                    const open = checked === true;
                    field.onChange(open);
                    if (open) setValue("assigneeIds", [], { shouldDirty: true, shouldValidate: true });
                  }}
                />
              )}
            />
          </div>
          <AssigneePicker
            inputRef={searchRef}
            disabled={saving || values.isOpen}
            addedIds={assigned}
            window={window}
            excludeShiftId={shift?.id}
            onAdd={addPerson}
            describedBy="assignees-note"
          />
          <p
            id="assignees-note"
            className={cn("text-xs", assigneeErrorShown ? "font-semibold text-danger-text" : "text-muted", !assigneeError && "sr-only")}
            role={assigneeErrorShown ? "alert" : undefined}
          >
            {values.isOpen ? "An open shift has nobody assigned. Untick Open shift to add people." : assigneeError}
          </p>
          {assigned.length ? (
            <ul className="flex flex-col gap-2" aria-label="Assigned people">
              {assigned.map((id) => {
                const person = people[id];
                if (!person) return null;
                const conflict = conflictIds.has(id);
                return (
                  <li key={id} className="relative flex items-center gap-3 rounded-lg border border-border bg-surface p-2">
                    <Avatar name={person.name} src={person.avatarUrl} size="lg" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate text-base font-bold text-foreground">{person.name}</span>
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-muted">
                          {person.role} · <span className="font-bold text-foreground">{formatMoney(person.rateCents)}</span>/h
                        </span>
                        {conflict ? (
                          <Badge tone="danger">! Schedule conflict</Badge>
                        ) : person.status === "confirmed" ? (
                          <Badge tone="success">Confirmed</Badge>
                        ) : person.status === "pending" ? (
                          <Badge tone="warning">Pending</Badge>
                        ) : null}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePerson(id)}
                      aria-label={`Remove ${person.name}`}
                      className="absolute -top-2 -right-2 rounded-full bg-surface text-danger hover:text-danger-dark disabled:text-disabled"
                    >
                      <IconCircleXFilled aria-hidden className="size-5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </Section>

        <BudgetCheckpoint
          paidMinutes={paid}
          costCents={cost}
          estimateCents={estimate}
          budgetCents={month.data?.budgetCents ?? null}
          month={month.data?.month ?? null}
          today={londonDate(new Date())}
          loading={!!budgetDate && month.isPending}
        />

        <Section className="gap-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea
            id="notes"
            placeholder="(Optional)"
            aria-invalid={!!errorFor("notes") || undefined}
            aria-describedby="notes-count notes-error"
            {...register("notes")}
          />
          <div className="flex items-start justify-between gap-2">
            <FieldError id="notes-error">{errorFor("notes")}</FieldError>
            <p id="notes-count" className="ml-auto text-xs text-muted">
              <span className={cn("font-bold", notesCount > NOTES_MAX ? "text-danger-text" : "text-foreground")}>
                {notesCount}
              </span>
              /{NOTES_MAX}
              <span className="sr-only"> characters</span>
            </p>
          </div>
        </Section>
      </fieldset>
    </form>
  );
}
