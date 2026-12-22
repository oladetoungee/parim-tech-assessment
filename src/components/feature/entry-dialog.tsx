import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { FieldError, type EntryInput } from "@/lib/schedule/api";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/schedule/categories";
import type { Employee } from "@/lib/schedule/types";

/* Shape checks only. The booking rules come from the API as field errors. */
const schema = z.object({
  employeeId: z.string().min(1, "Choose a person."),
  category: z.enum(CATEGORY_KEYS as [string, ...string[]], { message: "Choose a category." }),
  startDate: z.iso.date("Enter a start date."),
  endDate: z.iso.date("Enter an end date."),
  note: z.string().max(500, "Keep the note under 500 characters."),
});

type FormValues = z.infer<typeof schema>;

type EntryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "edit";
  employees: Employee[];
  defaults: Partial<EntryInput>;
  onSave: (input: EntryInput) => Promise<void>;
};

export function EntryDialog({ open, onOpenChange, mode, employees, defaults, onSave }: EntryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={mode === "add" ? "Add entry" : "Edit entry"}>
        {/* Remounts with fresh defaults each time the dialog opens. */}
        {open ? <EntryForm employees={employees} defaults={defaults} onSave={onSave} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EntryForm({ employees, defaults, onSave }: Pick<EntryDialogProps, "employees" | "defaults" | "onSave">) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isValid, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: {
      employeeId: defaults.employeeId ?? "",
      category: defaults.category ?? "",
      startDate: defaults.startDate ?? "",
      endDate: defaults.endDate ?? defaults.startDate ?? "",
      note: defaults.note ?? "",
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSave({ ...values, category: values.category as EntryInput["category"], note: values.note || null });
    } catch (error) {
      if (error instanceof FieldError) setError(error.field, { message: error.message });
      else setError("root", { message: "Could not save. Try again." });
    }
  });

  const describedBy = (name: keyof FormValues) => (errors[name] ? `${name}-error` : undefined);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field id="employeeId" label="Person" error={errors.employeeId?.message}>
        <Controller
          control={control}
          name="employeeId"
          render={({ field }) => (
            <Select
              id="employeeId"
              placeholder="Choose a person"
              value={field.value}
              onValueChange={field.onChange}
              invalid={Boolean(errors.employeeId)}
              options={employees.map((employee) => ({ value: employee.id, label: employee.name }))}
            />
          )}
        />
      </Field>
      <Field id="category" label="Category" error={errors.category?.message}>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Select
              id="category"
              placeholder="Choose a category"
              value={field.value}
              onValueChange={field.onChange}
              invalid={Boolean(errors.category)}
              options={CATEGORIES.map((category) => ({ value: category.key, label: category.label }))}
            />
          )}
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field id="startDate" label="Start date" error={errors.startDate?.message}>
          <Input
            id="startDate"
            type="date"
            aria-invalid={Boolean(errors.startDate) || undefined}
            aria-describedby={describedBy("startDate")}
            {...register("startDate")}
          />
        </Field>
        <Field id="endDate" label="End date" error={errors.endDate?.message}>
          <Input
            id="endDate"
            type="date"
            aria-invalid={Boolean(errors.endDate) || undefined}
            aria-describedby={describedBy("endDate")}
            {...register("endDate")}
          />
        </Field>
      </div>
      <Field id="note" label="Note (optional)" error={errors.note?.message}>
        <Textarea id="note" aria-describedby={describedBy("note")} {...register("note")} />
      </Field>
      {errors.root ? (
        <p role="alert" className="text-xs text-danger">
          {errors.root.message}
        </p>
      ) : null}
      <div className="mt-2 flex justify-end gap-3">
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="primary" disabled={!isValid || isSubmitting}>
          {isSubmitting ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
