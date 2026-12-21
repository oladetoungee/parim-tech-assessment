// @vitest-environment node
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { GET as getMonthBudget } from "@/app/api/budget/month/route";
import { GET as searchEmployees } from "@/app/api/employees/route";
import { GET as getShift, PUT as updateShift } from "@/app/api/shifts/[id]/route";
import { POST as createShift } from "@/app/api/shifts/route";
import { GET as getSites } from "@/app/api/sites/route";
import { GET as getWeek } from "@/app/api/weeks/[monday]/route";
import { db } from "@/db/client";
import { employees } from "@/db/schema";
import {
  apiErrorSchema,
  employeeSearchSchema,
  monthBudgetSchema,
  saveShiftResponseSchema,
  shiftSchema,
  sitesSchema,
  weekSchema,
} from "@/lib/schemas/api";
import { emptyShiftForm, type ShiftFormValues } from "@/lib/schemas/shift-form";

vi.mock("@/db/client", async () => (await import("@/test/db")).createTestDb());
// The handlers are called directly, outside a Next.js request, where `connection()` throws.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

/** The seed's week: 21 to 27 December 2026, when London is on GMT. */
const MONDAY = "2026-12-21";
/** The hourly rates of the eight people on the seeded "team" shifts, added up. */
const TEAM_HOURLY_CENTS = 40_500;

const url = (path: string) => `http://localhost${path}`;
const params = <T>(value: T) => ({ params: Promise.resolve(value) });

function post(values: unknown, key?: string) {
  return createShift(
    new Request(url("/api/shifts"), {
      method: "POST",
      headers: { "content-type": "application/json", ...(key ? { "Idempotency-Key": key } : {}) },
      body: JSON.stringify(values),
    }),
    undefined,
  );
}

function put(id: string, values: unknown) {
  return updateShift(
    new Request(url(`/api/shifts/${id}`), { method: "PUT", body: JSON.stringify(values) }),
    params({ id }),
  );
}

async function errorOf(response: Response) {
  return apiErrorSchema.parse(await response.json()).error;
}

function form(patch: Partial<ShiftFormValues>): ShiftFormValues {
  return {
    ...emptyShiftForm,
    siteId: "site-soho",
    startDate: "2027-01-04",
    startTime: "09:00",
    endTime: "13:00",
    assigneeIds: ["emp-john"],
    ...patch,
  };
}

describe("GET /api/weeks/:monday", () => {
  it("returns the week's shifts, each day's totals and the budget", async () => {
    const response = await getWeek(new Request(url(`/api/weeks/${MONDAY}`)), params({ monday: MONDAY }));
    expect(response.status).toBe(200);
    const week = weekSchema.parse(await response.json());

    expect(week.shifts).toHaveLength(8);
    expect(week.budgetCents).toBe(1_650_000);
    // Monday: 4h for the team.
    expect(week.days[0]).toEqual({ date: MONDAY, minutes: 240, costCents: 4 * TEAM_HOURLY_CENTS, overBudget: false });
    // Tuesday: 3.5h and 6h, over the day's share of $2,357.14.
    expect(week.days[1]).toMatchObject({ minutes: 570, costCents: 9.5 * TEAM_HOURLY_CENTS, overBudget: true });
    // Saturday's overnight shift counts toward Saturday, not Sunday.
    expect(week.days[5].minutes).toBe(690);
    expect(week.days[6].minutes).toBe(0);
    expect(week.totalCostCents).toBe(week.days.reduce((sum, d) => sum + d.costCents, 0));
  });

  it("refuses a day that isn't a Monday", async () => {
    const response = await getWeek(new Request(url("/api/weeks/2026-12-22")), params({ monday: "2026-12-22" }));
    expect(response.status).toBe(400);
    expect(await errorOf(response)).toMatchObject({ code: "VALIDATION", fields: { monday: "Weeks start on a Monday" } });
  });
});

describe("reads", () => {
  it("GET /api/shifts/:id returns the shift, or a 404", async () => {
    const found = await getShift(new Request(url("/api/shifts/shift-0008")), params({ id: "shift-0008" }));
    const shift = shiftSchema.parse(await found.json());
    expect(shift).toMatchObject({ notes: "Contact Kat and assign substitute just in case", durationMinutes: 690 });

    const missing = await getShift(new Request(url("/api/shifts/nope")), params({ id: "nope" }));
    expect(missing.status).toBe(404);
    expect((await errorOf(missing)).code).toBe("NOT_FOUND");
  });

  it("GET /api/sites returns the three sites", async () => {
    const sites = sitesSchema.parse(await (await getSites(new Request(url("/api/sites")), undefined)).json());
    expect(sites.map((s) => s.name)).toEqual(["Coral Greenwich", "Coral Shoreditch", "Coral Soho"]);
  });

  it("GET /api/budget/month returns the month's spend, over budget as in the design", async () => {
    const response = await getMonthBudget(new Request(url("/api/budget/month?date=2026-12-22")), undefined);
    const month = monthBudgetSchema.parse(await response.json());
    expect(month).toMatchObject({ month: "2026-12", budgetCents: 82_000, daysLeft: 9, overBudget: true });
    expect(month.spentCents).toBeGreaterThan(0);

    const bad = await getMonthBudget(new Request(url("/api/budget/month?date=2026-02-30")), undefined);
    expect(bad.status).toBe(400);
  });
});

describe("GET /api/employees", () => {
  async function search(query: string) {
    const response = await searchEmployees(new Request(url(`/api/employees?${query}`)), undefined);
    expect(response.status).toBe(200);
    return employeeSearchSchema.parse(await response.json());
  }

  it("finds people by name, without a conflict when no times are given", async () => {
    expect(await search("q=kath")).toEqual([expect.objectContaining({ id: "emp-katherine", conflict: false })]);
    expect(await search("q=%25")).toEqual([]);
  });

  it("flags people in an overlapping shift but still lists them", async () => {
    // Monday's shift-0001 runs 09:00 to 13:00.
    const during = "start=2026-12-21T10:00:00.000Z&end=2026-12-21T11:00:00.000Z";
    expect((await search(`q=kath&${during}`))[0].conflict).toBe(true);
    // Back to back is fine.
    expect((await search("q=kath&start=2026-12-21T13:00:00.000Z&end=2026-12-21T14:00:00.000Z"))[0].conflict).toBe(false);
    // The shift being edited never conflicts with itself.
    expect((await search(`q=kath&${during}&excludeShiftId=shift-0001`))[0].conflict).toBe(false);
  });
});

describe("POST /api/shifts", () => {
  it("creates a shift with new people pending at their current rate", async () => {
    const response = await post(form({ notes: "New" }), "create-1");
    expect(response.status).toBe(201);
    const { shift, overBudget } = saveShiftResponseSchema.parse(await response.json());
    expect(shift).toMatchObject({
      version: 1,
      isOpen: false,
      durationMinutes: 240,
      costCents: 20_000,
      assignees: [expect.objectContaining({ employeeId: "emp-john", status: "pending", rateCents: 5_000 })],
    });
    expect(overBudget).toBe(false);
  });

  it("returns the first shift when a request is repeated with the same Idempotency-Key", async () => {
    const values = form({ startDate: "2027-01-05" });
    const [first, second] = await Promise.all([post(values, "double-click"), post(values, "double-click")]);
    const ids = [(await first.json()).shift.id, (await second.json()).shift.id];
    expect(ids[0]).toBe(ids[1]);
    expect([first.status, second.status].sort()).toEqual([200, 201]);
  });

  it("refuses someone already in an overlapping shift", async () => {
    const response = await post(form({ startDate: MONDAY, startTime: "12:00", endTime: "14:00", assigneeIds: ["emp-katherine", "emp-cathy"] }));
    expect(response.status).toBe(409);
    expect(await errorOf(response)).toEqual({
      code: "SCHEDULE_CONFLICT",
      message: "Katherine Doe is already in an overlapping shift.",
      employeeIds: ["emp-katherine"],
    });
  });

  it("lets only one of two managers book the same person at the same time", async () => {
    const values = form({ startDate: "2027-01-06", assigneeIds: ["emp-sofia"] });
    const statuses = (await Promise.all([post(values, "manager-a"), post(values, "manager-b")])).map((r) => r.status);
    expect(statuses.sort()).toEqual([201, 409]);
  });

  it("allows an open shift with nobody assigned", async () => {
    const response = await post(form({ startDate: "2027-01-07", isOpen: true, assigneeIds: [] }));
    expect(response.status).toBe(201);
    expect((await response.json()).shift).toMatchObject({ isOpen: true, assignees: [], costCents: 0 });
  });

  it("checks the shared schema's rules and the database's", async () => {
    const before = await post(form({ endTime: "08:00" }));
    expect(before.status).toBe(400);
    expect((await errorOf(before)).fields).toEqual({ endTime: expect.stringContaining("after the start") });

    const unknownSite = await post(form({ siteId: "site-nowhere" }));
    expect((await errorOf(unknownSite)).fields).toEqual({ siteId: "This site doesn't exist" });

    const unknownPerson = await post(form({ assigneeIds: ["emp-nobody"] }));
    expect((await errorOf(unknownPerson)).fields).toEqual({ assigneeIds: "Someone on this shift isn't an employee" });

    const notJson = await createShift(new Request(url("/api/shifts"), { method: "POST", body: "{" }), undefined);
    expect(notJson.status).toBe(400);
  });
});

describe("PUT /api/shifts/:id", () => {
  it("updates the shift, bumps the version and keeps who had confirmed", async () => {
    const response = await put("shift-0008", {
      ...form({
        startDate: "2026-12-26",
        startTime: "22:00",
        sameDay: false,
        endDate: "2026-12-27",
        endTime: "09:30",
        assigneeIds: ["emp-katherine", "emp-marco"],
      }),
      version: 1,
    });
    expect(response.status).toBe(200);
    const { shift } = saveShiftResponseSchema.parse(await response.json());
    expect(shift.version).toBe(2);
    expect(shift.assignees).toEqual([
      expect.objectContaining({ employeeId: "emp-katherine", status: "confirmed" }),
      expect.objectContaining({ employeeId: "emp-marco", status: "pending", rateCents: 6_000 }),
    ]);
  });

  it("refuses a save over someone else's edit", async () => {
    const stale = await put("shift-0008", { ...form({ startDate: "2026-12-26" }), version: 1 });
    expect(stale.status).toBe(409);
    expect((await errorOf(stale)).code).toBe("STALE_VERSION");
  });

  it("doesn't count the shift being edited as a conflict with itself", async () => {
    const response = await put("shift-0001", {
      ...form({ startDate: MONDAY, startTime: "09:00", endTime: "13:30", assigneeIds: ["emp-katherine"] }),
      version: 1,
    });
    expect(response.status).toBe(200);
  });

  it("keeps past costs when a rate changes later", async () => {
    const read = async () => shiftSchema.parse(await (await getShift(new Request(url("/x")), params({ id: "shift-0002" }))).json());
    const before = await read();
    await db.update(employees).set({ hourlyRateCents: 9_900 }).where(eq(employees.id, "emp-john"));
    expect((await read()).costCents).toBe(before.costCents);
  });

  it("returns 404 for a shift that doesn't exist", async () => {
    const response = await put("nope", { ...form({}), version: 1 });
    expect(response.status).toBe(404);
  });
});
