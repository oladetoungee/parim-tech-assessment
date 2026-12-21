import type { AssigneeStatus, Employee, Site } from "@/lib/schemas/api";

/** Mock data, shaped like the seed data the plan describes: 3 sites, 10 employees. */

export const WEEKLY_BUDGET_CENTS = 1_650_000;
export const MONTHLY_BUDGET_CENTS = 82_000;
/** The month figure in the design, "$1,280.00 / $820", is over budget on purpose. */
export const MONTH_SPENT_CENTS = 128_000;

export const sites: Site[] = [
  { id: "site-soho", name: "Coral Soho", address: "21 Greek Street, London W1D 4DZ" },
  { id: "site-shoreditch", name: "Coral Shoreditch", address: "8 Rivington Street, London EC2A 3DU" },
  { id: "site-greenwich", name: "Coral Greenwich", address: "55 Mill Lane, London SE10 9GB" },
];

export const employees: Employee[] = [
  { id: "emp-katherine", name: "Katherine Doe", role: "Waitress", hourlyRateCents: 5_000, avatarUrl: "/avatars/katherine-doe.png" },
  { id: "emp-john", name: "John Smith", role: "Waiter", hourlyRateCents: 5_000, avatarUrl: "/avatars/john-smith.png" },
  { id: "emp-tom", name: "Tom Clarke", role: "Chef", hourlyRateCents: 6_500, avatarUrl: null },
  { id: "emp-marco", name: "Marco Rossi", role: "Chef", hourlyRateCents: 6_000, avatarUrl: "/avatars/marco-rossi.png" },
  { id: "emp-carol", name: "Carol Saragosa", role: "Bartender", hourlyRateCents: 5_000, avatarUrl: null },
  { id: "emp-cathy", name: "Cathy Leung", role: "Waiter", hourlyRateCents: 5_000, avatarUrl: null },
  { id: "emp-priya", name: "Priya Patel", role: "Waitress", hourlyRateCents: 4_500, avatarUrl: null },
  { id: "emp-aisha", name: "Aisha Bello", role: "Bartender", hourlyRateCents: 4_800, avatarUrl: null },
  { id: "emp-liam", name: "Liam O'Brien", role: "Waiter", hourlyRateCents: 4_200, avatarUrl: null },
  { id: "emp-sofia", name: "Sofia Garcia", role: "Waitress", hourlyRateCents: 4_500, avatarUrl: null },
];

/** Someone the mock search always flags, so the "Schedule conflict" chip can be seen. */
export const CONFLICTED_EMPLOYEE_ID = "emp-katherine";

type TemplateShift = {
  /** 0 is Monday. */
  day: number;
  start: string;
  end: string;
  /** Days after `day` that the shift ends, for overnight shifts. */
  endDayOffset?: number;
  breakStart?: string;
  breakEnd?: string;
  siteId: string;
  people: Array<[string, AssigneeStatus]>;
  notes?: string;
};

const team8: Array<[string, AssigneeStatus]> = [
  ["emp-katherine", "confirmed"],
  ["emp-john", "confirmed"],
  ["emp-tom", "confirmed"],
  ["emp-marco", "confirmed"],
  ["emp-priya", "confirmed"],
  ["emp-aisha", "confirmed"],
  ["emp-liam", "confirmed"],
  ["emp-sofia", "confirmed"],
];

/** One week of shifts, laid out like the "Shift View · Weekly" screen. Any week shows this pattern. */
export const weekTemplate: TemplateShift[] = [
  { day: 0, start: "09:00", end: "13:00", siteId: "site-soho", people: team8 },
  { day: 1, start: "08:00", end: "11:30", siteId: "site-soho", people: team8 },
  { day: 1, start: "12:00", end: "18:00", siteId: "site-shoreditch", people: team8 },
  // An open shift: nobody assigned yet, grey stripe and an Assign button.
  { day: 2, start: "07:00", end: "11:30", siteId: "site-greenwich", people: [] },
  // Someone still pending: orange stripe.
  {
    day: 2,
    start: "12:00",
    end: "18:00",
    siteId: "site-soho",
    people: [
      ["emp-cathy", "confirmed"],
      ["emp-carol", "confirmed"],
      ["emp-priya", "pending"],
      ["emp-liam", "pending"],
      ["emp-sofia", "pending"],
      ["emp-aisha", "pending"],
    ],
  },
  // Crosses midnight, so the card names both days.
  { day: 3, start: "19:00", end: "07:30", endDayOffset: 1, siteId: "site-shoreditch", people: team8 },
  { day: 3, start: "12:30", end: "18:00", siteId: "site-greenwich", people: [] },
  // The "View/Edit Shift Details" screen.
  {
    day: 5,
    start: "22:00",
    end: "09:30",
    endDayOffset: 1,
    siteId: "site-soho",
    people: [
      ["emp-katherine", "confirmed"],
      ["emp-carol", "pending"],
      ["emp-john", "confirmed"],
    ],
    notes: "Contact Kat and assign substitute just in case",
  },
];
