"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SaveShiftResponse } from "@/lib/schemas/api";
import type { ShiftInput, ShiftUpdate } from "@/lib/schemas/shift";
import { monthOf } from "@/lib/time";
import { useApi } from "./api-provider";
import type { EmployeeSearchParams } from "./client";

export const queryKeys = {
  week: (monday: string) => ["week", monday] as const,
  shift: (id: string) => ["shift", id] as const,
  sites: ["sites"] as const,
  employees: (params: EmployeeSearchParams) => ["employees", params] as const,
  month: (month: string) => ["budget", "month", month] as const,
};

export function useWeek(monday: string) {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.week(monday), queryFn: () => api.getWeek(monday) });
}

export function useShift(id: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.shift(id ?? ""),
    queryFn: () => api.getShift(id!),
    enabled: !!id,
    staleTime: 0,
  });
}

export function useSites() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.sites, queryFn: () => api.getSites(), staleTime: Infinity });
}

export function useEmployeeSearch(params: EmployeeSearchParams, enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.employees(params),
    queryFn: () => api.searchEmployees(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}

/** The month's spend so far, for the month a date falls in. */
export function useMonthBudget(date: string | null) {
  const api = useApi();
  const month = date ? monthOf(date) : "";
  return useQuery({
    queryKey: queryKeys.month(month),
    queryFn: () => api.getMonthBudget(`${month}-01`),
    enabled: !!date,
    placeholderData: keepPreviousData,
  });
}

export type SaveShiftVariables =
  | { mode: "create"; input: ShiftInput; idempotencyKey: string }
  | { mode: "update"; id: string; input: ShiftUpdate };

/** Saves a shift, then reloads the week, month and search data. */
export function useSaveShift() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation<SaveShiftResponse, Error, SaveShiftVariables>({
    mutationFn: (v) =>
      v.mode === "create" ? api.createShift(v.input, v.idempotencyKey) : api.updateShift(v.id, v.input),
    onSuccess: async ({ shift }) => {
      queryClient.setQueryData(queryKeys.shift(shift.id), { shift });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["week"] }),
        queryClient.invalidateQueries({ queryKey: ["budget"] }),
        queryClient.invalidateQueries({ queryKey: ["employees"] }),
      ]);
    },
  });
}
