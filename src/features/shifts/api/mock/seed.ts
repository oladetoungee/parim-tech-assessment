import type { AssigneeStatus, Employee, Site } from "@/lib/schemas/api";
import { addDays, fromLondon } from "@/lib/time";

// Seed data for the mock API, placed around the current week so the board
// always has something on it. Step 2 seeds the database with the same people.

export const WEEKLY_BUDGET_CENTS = 1_650_000; // $16,500
export const MONTHLY_BUDGET_CENTS = 82_000; // $820

export const sites: Site[] = [
  { id: "site-1", name: "Coral Kitchen", address: "55 Mi Mi St, Oatley NSW 2223" },
  { id: "site-2", name: "The Reef Bar", address: "12 Harbour Rd, Lorem Ipsum City" },
  { id: "site-3", name: "Lagoon Terrace", address: "8 Shell Lane, Yesland" },
];

export const employees: Employee[] = [
  { id: "emp-1", name: "Katherine Doe", role: "Waitress", hourlyRateCents: 5000, avatarUrl: null },
  { id: "emp-2", name: "Carol Saragosa", role: "Bartender", hourlyRateCents: 5000, avatarUrl: null },
  { id: "emp-3", name: "John Smith", role: "Waiter", hourlyRateCents: 5000, avatarUrl: null },
  { id: "emp-4", name: "Cathy Leung", role: "Waiter", hourlyRateCents: 5000, avatarUrl: null },
  { id: "emp-5", name: "Tomás García", role: "Chef", hourlyRateCents: 6500, avatarUrl: null },
  { id: "emp-6", name: "Amara Okafor", role: "Chef", hourlyRateCents: 6000, avatarUrl: null },
  { id: "emp-7", name: "Priya Nair", role: "Bartender", hourlyRateCents: 4500, avatarUrl: null },
  { id: "emp-8", name: "Liam O'Brien", role: "Waiter", hourlyRateCents: 4000, avatarUrl: null },
  { id: "emp-9", name: "Sofia Rossi", role: "Waitress", hourlyRateCents: 4000, avatarUrl: null },
  { id: "emp-10", name: "Kenji Tanaka", role: "Chef", hourlyRateCents: 7000, avatarUrl: null },
];

export type SeedShift = {
  id: string;
  siteId: string;
  startsAt: string;
  endsAt: string;
  breakStart: string | null;
  breakEnd: string | null;
  isOpen: boolean;
  notes: string;
  version: number;
  updatedAt: string;
  assignees: { employeeId: string; status: AssigneeStatus; rateCents: number }[];
};

const rate = (id: string) => employees.find((e) => e.id === id)!.hourlyRateCents;

/** Shifts for the week starting `monday`, plus one the week before. */
export function seedShifts(monday: string, now: Date): SeedShift[] {
  const at = (day: number, time: string) => fromLondon(addDays(monday, day), time)!.toISOString();
  const edited = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();
  let n = 0;
  const shift = (
    day: number,
    start: string,
    endDay: number,
    end: string,
    people: [string, AssigneeStatus][],
    extra: Partial<SeedShift> = {},
  ): SeedShift => ({
    id: `shift-${++n}`,
    siteId: "site-1",
    startsAt: at(day, start),
    endsAt: at(endDay, end),
    breakStart: null,
    breakEnd: null,
    isOpen: people.length === 0,
    notes: "",
    version: 1,
    updatedAt: edited,
    assignees: people.map(([employeeId, status]) => ({ employeeId, status, rateCents: rate(employeeId) })),
    ...extra,
  });

  const all: [string, AssigneeStatus][] = employees.slice(0, 8).map((e) => [e.id, "confirmed"]);

  return [
    // Monday: everyone confirmed.
    shift(0, "09:00", 0, "13:00", all),
    // Tuesday: a morning and an afternoon shift.
    shift(1, "08:00", 1, "11:30", all, { siteId: "site-2" }),
    shift(1, "12:00", 1, "18:00", all, {
      breakStart: at(1, "14:30"),
      breakEnd: at(1, "15:00"),
      notes: "Contact Kat and assign a substitute just in case",
    }),
    // Wednesday: an open shift, and one where people still have to confirm.
    shift(2, "08:30", 2, "17:30", [], { siteId: "site-3" }),
    shift(2, "12:00", 2, "18:00", [
      ["emp-1", "confirmed"],
      ["emp-2", "confirmed"],
      ["emp-3", "pending"],
      ["emp-4", "pending"],
      ["emp-5", "pending"],
      ["emp-10", "pending"],
    ]),
    // Thursday: an overnight shift into Friday, and an open one.
    shift(3, "19:00", 4, "07:30", all.slice(0, 6), { siteId: "site-2" }),
    shift(3, "12:30", 3, "18:00", []),
    // Saturday: a long kitchen day that goes over the day's share.
    shift(5, "07:00", 5, "23:00", [
      ["emp-5", "confirmed"],
      ["emp-6", "confirmed"],
      ["emp-10", "confirmed"],
      ["emp-7", "pending"],
      ["emp-8", "confirmed"],
      ["emp-9", "confirmed"],
    ]),
    // Sunday 22:00 into Monday morning: counts toward Sunday.
    shift(6, "22:00", 7, "06:00", [
      ["emp-7", "confirmed"],
      ["emp-8", "pending"],
    ]),
    // Last week, so moving back a week shows something.
    shift(-4, "10:00", -4, "16:00", [
      ["emp-1", "confirmed"],
      ["emp-2", "confirmed"],
    ]),
  ];
}
