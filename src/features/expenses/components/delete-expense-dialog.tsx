"use client";

import { Trash } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/dates";
import { formatEur } from "@/lib/money";
import type { Expense } from "@/lib/schemas/expense";
import { CATEGORIES } from "../categories";
import { useDeleteExpense } from "../queries";
import { CategoryIcon } from "./category-badge";

export function DeleteExpenseDialog({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const remove = useDeleteExpense();

  const confirm = () => {
    if (!expense) return;
    onClose(); // the row disappears straight away (optimistic) and comes back if the request fails
    remove.mutate(expense, {
      onSuccess: () => toast.success("Expense deleted"),
      onError: () => toast.error("Couldn't delete the expense. It's back in the list."),
    });
  };

  return (
    <AlertDialog open={expense !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader className="items-center text-center sm:items-center sm:text-center">
          <span className="mb-1 flex size-12 items-center justify-center rounded-full bg-destructive-subtle text-destructive">
            <Trash className="size-5" aria-hidden />
          </span>
          <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
          <AlertDialogDescription>This can&apos;t be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        {expense && (
          <div className="flex items-center gap-3 rounded-md border bg-muted px-3 py-2">
            <CategoryIcon category={expense.category} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{expense.description ?? CATEGORIES[expense.category].label}</p>
              <p className="text-xs text-muted-foreground">{formatDate(expense.date)}</p>
            </div>
            <span className="text-sm font-semibold tabular-nums">{formatEur(expense.amountCents)}</span>
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={confirm}>
            <Trash /> Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
