"use client";

import { CalendarDays, Download, List, Plus, Receipt } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/app-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatMonth, isIsoMonth, monthOf, todayLocal } from "@/lib/dates";
import { parsePageSize } from "@/lib/pagination";
import type { Expense } from "@/lib/schemas/expense";
import { useSearchState } from "@/lib/use-search-state";
import { DeleteExpenseDialog } from "./delete-expense-dialog";
import { ExpenseCalendar } from "./expense-calendar";
import { ExpenseList, ExpenseListSkeleton } from "./expense-list";
import { ExpenseSheet, type SheetTarget } from "./expense-sheet";

export function ExpensesScreen() {
  const { params, set } = useSearchState();
  const view = params.get("view") === "calendar" ? "calendar" : "list";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = parsePageSize(params.get("pageSize"));
  const monthParam = params.get("month");
  const month = isIsoMonth(monthParam) ? monthParam : monthOf(todayLocal());

  const [sheet, setSheet] = useState<SheetTarget | null>(null);
  const [toDelete, setToDelete] = useState<Expense | null>(null);

  const add = (date?: string) => setSheet({ mode: "create", date });
  const edit = (expense: Expense) => setSheet({ mode: "edit", expense });
  const askDelete = (expense: Expense) => {
    setSheet(null);
    setToDelete(expense);
  };

  return (
    <>
      <PageHeader
        icon={Receipt}
        title="Expenses"
        description="Everything Alex and Sam have spent."
        actions={
          <>
            {/* A plain link: the route answers with a file, so the browser downloads it. */}
            <a
              href={view === "calendar" ? `/api/expenses/export?month=${month}` : "/api/expenses/export"}
              download
              className={buttonVariants({ variant: "outline" })}
              title={view === "calendar" ? `Download ${formatMonth(month)} as CSV` : "Download all expenses as CSV"}
            >
              <Download /> Export CSV
            </a>
            <Button onClick={() => add()}>
              <Plus /> Add expense
            </Button>
          </>
        }
      />

      <Tabs value={view} onValueChange={(v) => set({ view: v === "calendar" ? "calendar" : null })}>
        <TabsList className="mb-4">
          <TabsTrigger value="list" className="px-3">
            <List /> List
          </TabsTrigger>
          <TabsTrigger value="calendar" className="px-3">
            <CalendarDays /> Calendar
          </TabsTrigger>
        </TabsList>
        <TabsContent value="list">
          <ExpenseList
            page={page}
            pageSize={pageSize}
            onPageChange={(p) => set({ page: p === 1 ? null : p })}
            onPageSizeChange={(s) => set({ pageSize: s, page: null })}
            onAdd={() => add()}
            onEdit={edit}
            onDelete={askDelete}
          />
        </TabsContent>
        <TabsContent value="calendar">
          <ExpenseCalendar month={month} onMonthChange={(m) => set({ month: m })} onAdd={add} onEdit={edit} />
        </TabsContent>
      </Tabs>

      <ExpenseSheet target={sheet} onClose={() => setSheet(null)} onDelete={askDelete} />
      <DeleteExpenseDialog expense={toDelete} onClose={() => setToDelete(null)} />
    </>
  );
}

/** Shown while the page reads the URL, shaped like the screen above. */
export function ExpensesScreenSkeleton() {
  return (
    <div aria-busy="true">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <Skeleton className="mb-4 h-9 w-48" />
      <ExpenseListSkeleton />
    </div>
  );
}
