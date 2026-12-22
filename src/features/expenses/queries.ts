"use client";

/*
 * The only way screens get or change data. Every function calls the route handlers through ./api.
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Expense, ExpensePage, ExpenseRequest } from "@/lib/schemas/expense";
import { api, shouldRetry as retry } from "./api";

export const expenseKeys = {
  all: ["expenses"] as const,
  page: (page: number, pageSize: number) => ["expenses", "page", page, pageSize] as const,
  month: (month: string) => ["expenses", "month", month] as const,
  dashboard: (month: string) => ["dashboard", month] as const,
  members: ["members"] as const,
};

export function useMembers() {
  return useQuery({ queryKey: expenseKeys.members, queryFn: api.members, staleTime: Infinity, retry });
}

export function useExpensePage(page: number, pageSize: number) {
  return useQuery({
    queryKey: expenseKeys.page(page, pageSize),
    queryFn: () => api.expensePage(page, pageSize),
    placeholderData: keepPreviousData,
    retry,
  });
}

export function useExpenseMonth(month: string) {
  return useQuery({ queryKey: expenseKeys.month(month), queryFn: () => api.expenseMonth(month), retry });
}

export function useDashboard(month: string) {
  return useQuery({
    queryKey: expenseKeys.dashboard(month),
    queryFn: () => api.dashboard(month),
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
    // No automatic retry. Creates carry the client id, so a double submit can't add a second row;
    // updates carry the version, so a conflict comes back as 409 instead of overwriting.
    mutationFn: (body: ExpenseRequest) => (body.version === undefined ? api.create(body) : api.update(body)),
    // Also after a 409/404: the lists should show what the partner saved or deleted.
    onSettled: invalidate,
  });
}

/** Removes the row straight away and puts it back if the request fails. */
export function useDeleteExpense() {
  const qc = useQueryClient();
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (expense: Expense) => api.remove(expense.id),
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
