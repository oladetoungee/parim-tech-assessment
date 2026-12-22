import type { CategoryKey, Entry, Schedule, Team } from "./types";

/* Mock data shaped like GET /api/schedule. Hours are fixed numbers, not
   calculated: the real rules arrive with the API. People come from the design. */

export type MockState = "ready" | "loading" | "empty" | "error" | "save-error";

const TEAMS: Team[] = [
  {
    id: "team-marketing",
    name: "Marketing Team",
    employees: [
      person("e1", "team-marketing", "Ashley Brown", "ashley", 1, 160, 40),
      person("e2", "team-marketing", "Javier Holloway", "j_holloway", 2, 80, 16),
      person("e3", "team-marketing", "Stephen Harris", "stephen", 3, 160, 16),
      person("e4", "team-marketing", "Richard Walters", "richard_walt", 4, 80, 96, true),
      person("e5", "team-marketing", "Michael Simon", "michael", 5, 160, 80),
      person("e6", "team-marketing", "Melissa Bradley", "melissa_bradley", 6, 120, 12),
      person("e7", "team-marketing", "Victoria Griffin", "victoria.g", 7, 160, 16),
    ],
  },
  {
    id: "team-department",
    name: "Department Team",
    employees: [
      person("e8", "team-department", "Derek Larson", "dlarson", 8, 160, 0),
      person("e9", "team-department", "Grace Turner", "grace_t", 9, 120, 40),
      person("e10", "team-department", "Nina Patel-Montgomery-Whitfield", "nina", null, 160, 0),
      person("e11", "team-department", "Owen Clarke", "owen", null, null, 8),
    ],
  },
];

/** [employee, category, start day, end day]. Negative days fall in the previous month. */
const ENTRIES: Array<[string, CategoryKey, number, number]> = [
  ["e1", "full-day", 8, 12],
  ["e2", "morning", 16, 19],
  ["e3", "vacation", 3, 4],
  ["e3", "morning", 16, 19],
  ["e4", "remote", 3, 5],
  ["e4", "full-day", 8, 12],
  ["e4", "remote", 16, 17],
  ["e5", "full-day", -2, 5],
  ["e5", "full-day", 8, 12],
  ["e6", "morning", 8, 10],
  ["e7", "evening", 9, 12],
  ["e8", "vacation", -1, 4],
  ["e9", "remote", 22, 26],
  ["e11", "full-day", 15, 15],
];

export function getMockSchedule(month: string, state: "ready" | "empty"): Schedule {
  const empty = state === "empty";
  const entries: Entry[] = empty
    ? []
    : ENTRIES.map(([employeeId, category, start, end], index) => ({
        id: `entry-${index + 1}`,
        employeeId,
        category,
        startDate: dayOf(month, start),
        endDate: dayOf(month, end),
        note: null,
      }));

  return {
    month,
    teams: TEAMS.map((team) => ({
      ...team,
      employees: team.employees.map((employee) =>
        empty ? { ...employee, monthHours: 0, overContract: false } : employee,
      ),
    })),
    entries,
    summary: empty
      ? { totalHours: 0, byCategory: [] }
      : {
          totalHours: 324,
          byCategory: [
            { category: "full-day", hours: 176 },
            { category: "morning", hours: 60 },
            { category: "evening", hours: 16 },
            { category: "remote", hours: 72 },
          ],
        },
  };
}

function person(
  id: string,
  teamId: string,
  name: string,
  handle: string,
  photo: number | null,
  contractedHours: number | null,
  monthHours: number,
  overContract = false,
) {
  return {
    id,
    teamId,
    name,
    handle,
    photoUrl: photo ? `/avatars/${photo}.png` : null,
    contractedHours,
    monthHours,
    overContract,
  };
}

/** Day number within the month as YYYY-MM-DD, clamped to the month's last day. */
function dayOf(month: string, day: number) {
  const [year, monthIndex] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
  const date = new Date(Date.UTC(year, monthIndex - 1, Math.min(day, last)));
  return date.toISOString().slice(0, 10);
}
