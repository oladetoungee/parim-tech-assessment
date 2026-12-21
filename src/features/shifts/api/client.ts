import type {
  EmployeeSearchResponse,
  MonthBudgetResponse,
  SaveShiftResponse,
  ShiftResponse,
  SitesResponse,
  WeekResponse,
} from "@/lib/schemas/api";
import type { ShiftInput, ShiftUpdate } from "@/lib/schemas/shift";

/**
 * One method per endpoint in the plan. The mock in this step and the HTTP client
 * in step 2 both implement it, and both throw `ApiError` with the API's error body.
 */
export interface ApiClient {
  /** GET /api/weeks/:monday */
  getWeek(monday: string): Promise<WeekResponse>;
  /** GET /api/shifts/:id */
  getShift(id: string): Promise<ShiftResponse>;
  /** POST /api/shifts with an Idempotency-Key header */
  createShift(input: ShiftInput, idempotencyKey: string): Promise<SaveShiftResponse>;
  /** PUT /api/shifts/:id */
  updateShift(id: string, input: ShiftUpdate): Promise<SaveShiftResponse>;
  /** GET /api/employees?q=&start=&end=&excludeShiftId= */
  searchEmployees(params: EmployeeSearchParams): Promise<EmployeeSearchResponse>;
  /** GET /api/sites */
  getSites(): Promise<SitesResponse>;
  /** GET /api/budget/month?date= */
  getMonthBudget(date: string): Promise<MonthBudgetResponse>;
}

export type EmployeeSearchParams = {
  q: string;
  /** ISO instants of the shift being planned, for the conflict flag. */
  start?: string;
  end?: string;
  excludeShiftId?: string;
};
