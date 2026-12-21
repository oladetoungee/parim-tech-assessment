"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ShiftFormValues } from "@/lib/schemas/shift-form";
import { shiftsApi, type EmployeeSearchParams } from "./api";
import { useMockState } from "./mocks/mock-state";

export const shiftKeys = {
  week: (monday: string) => ["week", monday] as const,
  shift: (id: string) => ["shift", id] as const,
  sites: () => ["sites"] as const,
  employees: (params: EmployeeSearchParams) => ["employees", params] as const,
  monthBudget: (date: string) => ["month-budget", date] as const,
};

export function useWeek(monday: string) {
  const mock = useMockState();
  return useQuery({
    queryKey: [...shiftKeys.week(monday), mock],
    queryFn: () => shiftsApi.getWeek(monday, mock),
  });
}

export function useShift(id: string | null) {
  const mock = useMockState();
  return useQuery({
    queryKey: [...shiftKeys.shift(id ?? ""), mock],
    queryFn: () => shiftsApi.getShift(id ?? "", mock),
    enabled: !!id,
  });
}

export function useSites() {
  const mock = useMockState();
  return useQuery({
    queryKey: [...shiftKeys.sites(), mock],
    queryFn: () => shiftsApi.getSites(mock),
    staleTime: Infinity,
  });
}

export function useEmployeeSearch(params: EmployeeSearchParams) {
  const mock = useMockState();
  return useQuery({
    queryKey: [...shiftKeys.employees(params), mock],
    queryFn: () => shiftsApi.searchEmployees(params, mock),
    enabled: params.q.trim().length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useMonthBudget(date: string | null) {
  const mock = useMockState();
  return useQuery({
    queryKey: [...shiftKeys.monthBudget(date ?? ""), mock],
    queryFn: () => shiftsApi.getMonthBudget(date ?? "", mock),
    enabled: !!date,
  });
}

type SaveInput =
  | { kind: "create"; values: ShiftFormValues; idempotencyKey: string }
  | { kind: "update"; id: string; values: ShiftFormValues };

export function useSaveShift() {
  const mock = useMockState();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveInput) =>
      input.kind === "create"
        ? shiftsApi.createShift(input.values, input.idempotencyKey, mock)
        : shiftsApi.updateShift(input.id, input.values, mock),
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
