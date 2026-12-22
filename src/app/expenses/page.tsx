import type { Metadata } from "next";
import { Suspense } from "react";
import { ExpensesScreen, ExpensesScreenSkeleton } from "@/features/expenses/components/expenses-screen";

export const metadata: Metadata = { title: "Expenses" };

export default function ExpensesPage() {
  return (
    <Suspense fallback={<ExpensesScreenSkeleton />}>
      <ExpensesScreen />
    </Suspense>
  );
}
