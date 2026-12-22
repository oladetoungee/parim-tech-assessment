"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { deleteEntry, fetchSchedule, saveEntry, type EntryInput } from "@/lib/schedule/api";
import { CATEGORY_KEYS } from "@/lib/schedule/categories";
import { monthOf } from "@/lib/schedule/dates";
import type { MockState } from "@/lib/schedule/mock";
import type { CategoryKey, Entry } from "@/lib/schedule/types";
import { CategoryFilter } from "./category-filter";
import { EntryDialog } from "./entry-dialog";
import { ScheduleHeader } from "./schedule-header";
import { ScheduleError, ScheduleSkeleton } from "./schedule-states";
import { ScheduleTable } from "./schedule-table";
import { SummaryStrip } from "./summary-strip";

type DialogState = { mode: "add" | "edit"; id: string | null; defaults: Partial<EntryInput> } | null;

export function ScheduleScreen({ today, mockState }: { today: string; mockState: MockState }) {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(monthOf(today));
  const [categories, setCategories] = useState<CategoryKey[]>(CATEGORY_KEYS);
  const [openEntryId, setOpenEntryId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<Entry | null>(null);

  const query = useQuery({
    queryKey: ["schedule", month, mockState],
    queryFn: () => fetchSchedule(month, mockState),
    // Retries are out of scope (doc/plan.md); Reload is the way back.
    retry: false,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["schedule", month] });

  const remove = useMutation({
    mutationFn: (entry: Entry) => deleteEntry(month, entry.id),
    onSuccess: async () => {
      setToDelete(null);
      await refresh();
    },
  });

  const save = async (input: EntryInput) => {
    await saveEntry(month, input, dialog?.id ?? null, mockState);
    setDialog(null);
    await refresh();
  };

  const employees = query.data?.teams.flatMap((team) => team.employees) ?? [];

  return (
    <main className="mx-auto flex w-full max-w-page flex-col gap-6 px-4 py-10">
      <ScheduleHeader month={month} onMonthChange={setMonth} />

      {query.isPending ? (
        <ScheduleSkeleton />
      ) : query.isError ? (
        <ScheduleError message={query.error.message} onRetry={() => query.refetch()} />
      ) : (
        <>
          <SummaryStrip month={month} summary={query.data.summary} />
          <CategoryFilter selected={categories} onChange={setCategories} />
          <ScheduleTable
            schedule={query.data}
            visibleCategories={categories}
            today={today}
            openEntryId={openEntryId}
            onOpenEntry={setOpenEntryId}
            onAdd={(employeeId, date) =>
              setDialog({ mode: "add", id: null, defaults: { employeeId, startDate: date, endDate: date } })
            }
            onEdit={(entry) => {
              setOpenEntryId(null);
              setDialog({ mode: "edit", id: entry.id, defaults: entry });
            }}
            onDelete={(entry) => {
              setOpenEntryId(null);
              setToDelete(entry);
            }}
          />
        </>
      )}

      <EntryDialog
        open={dialog !== null}
        onOpenChange={(open) => !open && setDialog(null)}
        mode={dialog?.mode ?? "add"}
        employees={employees}
        defaults={dialog?.defaults ?? {}}
        onSave={save}
      />
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete this entry?"
        description="It will be removed from the schedule."
        confirmLabel={remove.isPending ? "Deleting…" : "Delete"}
        pending={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
      />
    </main>
  );
}
