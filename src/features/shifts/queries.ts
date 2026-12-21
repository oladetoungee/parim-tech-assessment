"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ShiftFormValues } from "@/lib/schemas/shift-form";
import { shiftsApi, type EmployeeSearchParams } from "./api";

export const shiftKeys = {
  week: (monday: string) => ["week", monday] as const,
  shift: (id: string) => ["shift", id] as const,
  sites: () => ["sites"] as const,
  employees: (params: EmployeeSearchParams) => ["employees", params] as const,
  monthBudget: (date: string) => ["month-budget", date] as const,
};

export function useWeek(monday: string) {
  return useQuery({
    queryKey: shiftKeys.week(monday),
    queryFn: () => shiftsApi.getWeek(monday),
  });
}

export function useShift(id: string | null) {
  return useQuery({
    queryKey: shiftKeys.shift(id ?? ""),
    queryFn: () => shiftsApi.getShift(id ?? ""),
    enabled: !!id,
  });
}

export function useSites() {
  return useQuery({
    queryKey: shiftKeys.sites(),
    queryFn: () => shiftsApi.getSites(),
    staleTime: Infinity,
  });
}

export function useEmployeeSearch(params: EmployeeSearchParams) {
  return useQuery({
    queryKey: shiftKeys.employees(params),
    queryFn: () => shiftsApi.searchEmployees(params),
    enabled: params.q.trim().length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useMonthBudget(date: string | null) {
  return useQuery({
    queryKey: shiftKeys.monthBudget(date ?? ""),
    queryFn: () => shiftsApi.getMonthBudget(date ?? ""),
    enabled: !!date,
  });
}

type SaveInput =
  | { kind: "create"; values: ShiftFormValues; idempotencyKey: string }
  | { kind: "update"; id: string; values: ShiftFormValues };

export function useSaveShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveInput) =>
      input.kind === "create"
        ? shiftsApi.createShift(input.values, input.idempotencyKey)
        : shiftsApi.updateShift(input.id, input.values),
    // After a save, the week, the month and the search results reload.
    onSuccess: async ({ shift }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["week"] }),
        queryClient.invalidateQueries({ queryKey: ["month-budget"] }),
        queryClient.invalidateQueries({ queryKey: ["employees"] }),
        queryClient.invalidateQueries({ queryKey: shiftKeys.shift(shift.id) }),
      ]);
    },
  });
}
