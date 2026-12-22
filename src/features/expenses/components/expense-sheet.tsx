"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Euro, Loader2, Save, Trash } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { todayLocal } from "@/lib/dates";
import { centsToAmountInput } from "@/lib/money";
import {
  DESCRIPTION_MAX,
  expenseFormSchema,
  expenseInputSchema,
  type Expense,
  type ExpenseFormValues,
} from "@/lib/schemas/expense";
import { CATEGORY_OPTIONS } from "../categories";
import { useMembers, useSaveExpense } from "../queries";
import { CategoryIcon } from "./category-badge";
import { MemberAvatar } from "./member-avatar";

export type SheetTarget = { mode: "create"; date?: string } | { mode: "edit"; expense: Expense };

export function ExpenseSheet({ target, onClose, onDelete }: {
  target: SheetTarget | null;
  onClose: () => void;
  onDelete: (expense: Expense) => void;
}) {
  const editing = target?.mode === "edit" ? target.expense : null;
  return (
    <Sheet open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-0">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="text-lg">{editing ? "Edit expense" : "Add expense"}</SheetTitle>
          <SheetDescription>
            {editing ? "Change the details and save." : "Record what was spent, when and by whom."}
          </SheetDescription>
        </SheetHeader>
        {/* A fresh form per opening, so a new expense gets a new client id. */}
        {target && (
          <ExpenseForm
            key={editing ? `${editing.id}:${editing.version}` : `new:${target.mode === "create" ? target.date : ""}`}
            target={target}
            onDone={onClose}
            onDelete={onDelete}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function ExpenseForm({ target, onDone, onDelete }: {
  target: SheetTarget;
  onDone: () => void;
  onDelete: (expense: Expense) => void;
}) {
  const editing = target.mode === "edit" ? target.expense : null;
  const [id] = useState(() => editing?.id ?? crypto.randomUUID());
  const members = useMembers();
  const save = useSaveExpense();

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: editing
      ? {
          amount: centsToAmountInput(editing.amountCents),
          date: editing.date,
          category: editing.category,
          memberId: editing.memberId,
          description: editing.description ?? "",
        }
      : {
          amount: "",
          date: (target.mode === "create" && target.date) || todayLocal(),
          category: "groceries",
          memberId: "",
          description: "",
        },
  });
  const { errors } = form.formState;
  const description = useWatch({ control: form.control, name: "description" }) ?? "";

  const onSubmit = form.handleSubmit((values) => {
    const input = expenseInputSchema.parse({ ...values, id });
    save.mutate(
      { ...input, version: editing?.version },
      {
        onSuccess: () => {
          toast.success(editing ? "Expense updated" : "Expense added");
          onDone();
        },
        onError: (error) => toast.error(error.message),
      },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <Field id="amount" label="Amount" error={errors.amount?.message}>
          <div className="relative">
            <Euro className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              className="pl-9 text-base tabular-nums"
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? "amount-error" : undefined}
              autoFocus
              {...form.register("amount")}
            />
          </div>
        </Field>

        <Field id="date" label="Date" error={errors.date?.message}>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="date"
              type="date"
              min="2000-01-01"
              max="2100-12-31"
              className="pl-9"
              aria-invalid={!!errors.date}
              aria-describedby={errors.date ? "date-error" : undefined}
              {...form.register("date")}
            />
          </div>
        </Field>

        <Field id="category" label="Category" error={errors.category?.message}>
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="category" className="w-full" aria-invalid={!!errors.category}>
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      <CategoryIcon category={c.id} size="sm" />
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <fieldset className="space-y-2" aria-describedby={errors.memberId ? "memberId-error" : undefined}>
          <legend className="mb-2 text-sm font-medium text-foreground">Paid by</legend>
          <div className="grid grid-cols-2 gap-2">
            {(members.data ?? []).map((m) => (
              <label
                key={m.id}
                className={cn(
                  "flex h-11 cursor-pointer items-center gap-2 rounded-md border bg-card px-3 text-sm font-medium transition-colors",
                  "hover:bg-muted has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground",
                  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                )}
              >
                <input type="radio" value={m.id} className="sr-only" {...form.register("memberId")} />
                <MemberAvatar member={m} members={members.data} size="sm" />
                {m.name}
              </label>
            ))}
          </div>
          {errors.memberId && (
            <p id="memberId-error" className="text-sm text-destructive">
              {errors.memberId.message}
            </p>
          )}
        </fieldset>

        <Field
          id="description"
          label="Description"
          hint={`${description.length}/${DESCRIPTION_MAX}`}
          error={errors.description?.message}
        >
          <Textarea
            id="description"
            rows={3}
            placeholder="Optional, e.g. Weekly shop"
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? "description-error" : undefined}
            {...form.register("description")}
          />
        </Field>
      </div>

      <SheetFooter className="flex-row items-center border-t px-6 py-4">
        {editing && (
          <Button
            type="button"
            variant="ghost"
            className="mr-auto text-destructive hover:bg-destructive-subtle hover:text-destructive"
            onClick={() => onDelete(editing)}
          >
            <Trash /> Delete
          </Button>
        )}
        <Button type="button" variant="outline" className={cn(!editing && "ml-auto")} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Loader2 className="animate-spin" /> : <Save />}
          {editing ? "Save changes" : "Add expense"}
        </Button>
      </SheetFooter>
    </form>
  );
}

function Field({ id, label, hint, error, children }: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <Label htmlFor={id}>{label}</Label>
        {hint && <span className="text-xs text-muted-foreground tabular-nums">{hint}</span>}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
