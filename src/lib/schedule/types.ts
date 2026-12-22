/* Shapes of the schedule API (see doc/plan.md). Dates are YYYY-MM-DD text. */

export type CategoryKey = "full-day" | "morning" | "evening" | "remote" | "vacation";

export type Employee = {
  id: string;
  teamId: string;
  name: string;
  handle: string;
  photoUrl: string | null;
  /** Null means no contract. */
  contractedHours: number | null;
  monthHours: number;
  overContract: boolean;
};

export type Team = {
  id: string;
  name: string;
  employees: Employee[];
};

export type Entry = {
  id: string;
  employeeId: string;
  category: CategoryKey;
  startDate: string;
  endDate: string;
  note: string | null;
};

/** GET /api/schedule?month=YYYY-MM */
export type Schedule = {
  month: string;
  teams: Team[];
  entries: Entry[];
  summary: {
    totalHours: number;
    byCategory: Array<{ category: CategoryKey; hours: number }>;
  };
};
