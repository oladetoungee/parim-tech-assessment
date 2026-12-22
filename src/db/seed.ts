import type { CategoryKey } from "@/lib/schedule/types";
import { db } from "./index";
import { employees, entries, teams } from "./schema";

/* Small demo data: the people from the design, booked in the month the seed runs.
   Skips when teams already exist, so it never overwrites real data. */

const TEAMS = ["Marketing Team", "Department Team"];

// [team, name, handle, photo, contracted hours]
const PEOPLE: Array<[number, string, string, number | null, number | null]> = [
  [0, "Ashley Brown", "ashley", 1, 160],
  [0, "Javier Holloway", "j_holloway", 2, 80],
  [0, "Stephen Harris", "stephen", 3, 160],
  [0, "Richard Walters", "richard_walt", 4, 80],
  [0, "Michael Simon", "michael", 5, 160],
  [0, "Melissa Bradley", "melissa_bradley", 6, 120],
  [0, "Victoria Griffin", "victoria.g", 7, 160],
  [1, "Derek Larson", "dlarson", 8, 160],
  [1, "Grace Turner", "grace_t", 9, 120],
  [1, "Nina Patel-Montgomery-Whitfield", "nina", null, 160],
  [1, "Owen Clarke", "owen", null, null],
];

// [handle, category, start day, end day]. Days below 1 fall in the previous month.
const ENTRIES: Array<[string, CategoryKey, number, number]> = [
  ["ashley", "full-day", 8, 12],
  ["j_holloway", "morning", 16, 19],
  ["stephen", "vacation", 3, 4],
  ["stephen", "morning", 16, 19],
  ["richard_walt", "remote", 3, 5],
  ["richard_walt", "full-day", 8, 12],
  ["richard_walt", "remote", 16, 17],
  ["richard_walt", "full-day", 22, 24],
  ["michael", "full-day", -2, 5],
  ["michael", "full-day", 8, 12],
  ["melissa_bradley", "morning", 8, 10],
  ["victoria.g", "evening", 9, 12],
  ["dlarson", "vacation", -1, 4],
  ["grace_t", "remote", 22, 26],
  ["owen", "full-day", 15, 15],
];

function day(n: number) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), n)).toISOString().slice(0, 10);
}

async function seed() {
  if ((await db.select().from(teams).limit(1)).length > 0) {
    console.log("Already seeded.");
    return;
  }

  const teamIds = TEAMS.map(() => crypto.randomUUID());
  const employeeIds = new Map(PEOPLE.map(([, , handle]) => [handle, crypto.randomUUID()]));

  await db.batch([
    db.insert(teams).values(TEAMS.map((name, i) => ({ id: teamIds[i], name }))),
    db.insert(employees).values(
      PEOPLE.map(([team, name, handle, photo, contractedHours]) => ({
        id: employeeIds.get(handle)!,
        teamId: teamIds[team],
        name,
        handle,
        photoUrl: photo ? `/avatars/${photo}.png` : null,
        contractedHours,
      })),
    ),
    db.insert(entries).values(
      ENTRIES.map(([handle, category, start, end]) => ({
        employeeId: employeeIds.get(handle)!,
        category,
        startDate: day(start),
        endDate: day(end),
      })),
    ),
  ]);
  console.log(`Seeded ${TEAMS.length} teams, ${PEOPLE.length} people, ${ENTRIES.length} entries.`);
}

seed();
