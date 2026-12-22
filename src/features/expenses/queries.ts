"use client";

/*
 * The only way screens get or change data. Today the functions call the mock server;
 * step 2 points them at the route handlers and none of the components change.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Expense, ExpenseInput, ExpensePage } from "@/lib/schemas/expense";
import { mockApi, mockState } from "./mocks/server";

export const expenseKeys = {
  all: ["expenses"] as const,
  page: (page: number, pageSize: number) => ["expenses", "page", page, pageSize] as const,
  month: (month: string) => ["expenses", "month", month] as const,
  dashboard: (month: string) => ["dashboard", month] as const,
  members: ["members"] as const,
};

/** Reads keep TanStack's 3 retries, except in ?mock=error where the error should show at once. */
const retry = (failures: number) => mockState() !== "error" && failures < 3;

export function useMembers() {
  return useQuery({ queryKey: expenseKeys.members, queryFn: mockApi.members, staleTime: Infinity, retry });
}

export function useExpensePage(page: number, pageSize: number) {
  return useQuery({
    queryKey: expenseKeys.page(page, pageSize),
    queryFn: () => mockApi.expensePage(page, pageSize),
    placeholderData: keepPreviousData,
    retry,
  });
}

export function useExpenseMonth(month: string) {
  return useQuery({ queryKey: expenseKeys.month(month), queryFn: () => mockApi.expenseMonth(month), retry });
}

export function useDashboard(month: string) {
  return useQuery({
    queryKey: expenseKeys.dashboard(month),
    queryFn: () => mockApi.dashboard(month),
    placeholderData: keepPreviousData,
    retry,
  });
}

function useInvalidateAll() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: expenseKeys.all }),
      qc.invalidateQueries({ queryKey: ["dashboard"] }),
    ]);
}

export function useSaveExpense() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: ExpenseInput & { version?: number }) =>
      input.version === undefined ? mockApi.create(input) : mockApi.update({ ...input, version: input.version }),
    onSuccess: invalidate,
  });
}

/** Removes the row straight away and puts it back if the request fails. */
export function useDeleteExpense() {
  const qc = useQueryClient();
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (expense: Expense) => mockApi.remove(expense.id),
    onMutate: async (expense) => {
      await qc.cancelQueries({ queryKey: expenseKeys.all });
      const snapshot = qc.getQueriesData<ExpensePage | Expense[]>({ queryKey: expenseKeys.all });
      qc.setQueriesData<ExpensePage | Expense[]>({ queryKey: expenseKeys.all }, (data) => {
        if (!data) return data;
        if (Array.isArray(data)) return data.filter((e) => e.id !== expense.id);
        return { ...data, items: data.items.filter((e) => e.id !== expense.id), total: data.total - 1 };
      });
      return { snapshot };
    },
    onError: (_error, _expense, context) => {
      context?.snapshot.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSettled: invalidate,
  });
}
