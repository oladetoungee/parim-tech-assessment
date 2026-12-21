# Plan: weekly shift view and shift drawer

Coral is a staffing tool for restaurants and venues. A manager plans the week's shifts on an iPad. This app covers the weekly shift view and the drawer to create, view and edit a shift.

Design: Figma "Roster · Shifts Management · UI Kit", pages "Shift View · Weekly", "Create new shift" and "View/Edit Shift Details". Items marked *(design)* come from reading those screens.

## Decisions

- A week runs Monday to Sunday. A shift sits in the column of the day it starts, and its cost counts toward that day.
- One time zone for the whole business: Europe/London. Times are stored in UTC; days, weeks and months are worked out in Europe/London.
- Paid hours are the real hours worked, so a 22:00 to 06:00 shift is 7h on the March clock-change night and 9h in October.
- The budget is for the whole business: $16,500 a week and $820 a month. A day's share is the weekly budget divided by 7.
- Money is stored as whole cents.

## Data model

| Table | Fields | Rules |
| --- | --- | --- |
| `sites` | id, name, address | 3 seeded |
| `employees` | id, name, role (`Waiter`, `Waitress`, `Bartender`, `Chef`), hourlyRateCents, avatarUrl? | 10 seeded |
| `shifts` | id, siteId → sites, startsAt, endsAt, breakStart?, breakEnd?, isOpen, notes, version, updatedAt | end is after start; at most 16h; the break is set fully or not at all and sits inside the shift; notes up to 120 characters |
| `shift_assignees` | shiftId → shifts (deleted with the shift), employeeId → employees, status (`pending`, `confirmed`), rateCents | one row per person per shift; status *(design)* |
| `budgets` | period (`week`, `month`), amountCents | $16,500 a week, $820 a month |

- An open shift has no assignees. Any other shift has at least one.
- Nobody can be in two shifts that overlap at any site. Back-to-back shifts (one ends at 17:00, the next starts at 17:00) are fine. SQLite can't enforce overlaps, so the server checks inside the save transaction.
- `rateCents` stores the employee's rate at the moment they're assigned, so changing someone's rate later doesn't rewrite past costs.
- Cost is each assignee's rate × paid hours, where paid hours are the real time worked minus the break.
- The monthly figure in the design, "$1,280.00 / $820", is over budget on purpose so the warning shows.

## API

Route Handlers, with one Zod schema shared by the forms and the API.

| Endpoint | Returns |
| --- | --- |
| `GET /api/weeks/:monday` | the week's shifts with assignees, each day's hours, cost and whether it's over budget, the week's total and the weekly budget |
| `GET /api/shifts/:id` | one shift, for the drawer |
| `POST /api/shifts` | 201 with the new shift; takes an `Idempotency-Key` header |
| `PUT /api/shifts/:id` | 200 with the updated shift; takes `version` |
| `GET /api/employees?q=&start=&end=&excludeShiftId=` | search results, each with a `conflict` flag; the shift being edited is left out of the check, so it never conflicts with itself |
| `GET /api/sites` | the sites |
| `GET /api/budget/month?date=` | the month's spend so far |

The drawer works out the month's estimate itself: the month's spend plus this shift's cost, or with the shift's old cost swapped for its new one when editing.

Errors are shaped `{ error: { code, message, fields? } }`:

| Status | Code | When |
| --- | --- | --- |
| 400 | `VALIDATION` | a field breaks a rule; `fields` has a message for each one |
| 404 | `NOT_FOUND` | the shift doesn't exist |
| 409 | `SCHEDULE_CONFLICT` | someone would be in two overlapping shifts; lists the people involved |
| 409 | `STALE_VERSION` | someone else edited the shift since it was opened, so reload it |
| 500 | `INTERNAL` | anything else |

Going over budget never blocks a save. The response includes `overBudget` so the UI can show the warning.

## UI states

Week view:

- Loading skeleton, empty week, and an error with Retry.
- The amber line for the current time appears only on the current week *(design)*.
- The top-left corner shows the week's total cost and a link to the weekly budget. A day's header turns red when its cost is over the day's share of the weekly budget *(design)*.
- A card with nobody assigned shows an "Assign" button.
- Each card shows start and end, length, cost, "confirmed / assigned confirmed" and the assignees' avatars. Its top stripe is teal when everyone has confirmed, orange when someone is pending and grey for an open shift *(design)*.
- When "Same day" is off, the card reads "19:00 (Tue) - 12:00 (Wed)".

Drawer:

- Publish is disabled until the form is valid.
- While saving, Publish shows a spinner and every field is locked.
- When a schedule conflict blocks Publish, the people involved are marked "Schedule conflict" and the reason is shown next to the button.
- A save that goes over budget still works, and the budget checkpoint turns red.
- The budget checkpoint shows this shift's length and cost, and the month's estimated spend against the monthly budget.

## Edge cases

From the board:

- **A Sunday 22:00 shift that ends Monday morning** shows in Sunday's week, and its cost counts toward Sunday.
- **The clock change in March and October** uses real hours, so a 22:00 to 06:00 shift is 7h in March and 9h in October.
- **A double click on Publish:** the button is disabled while saving, and each new shift carries an `Idempotency-Key`, so a repeated request is ignored.
- **Two managers booking the same person at the same time:** the overlap check runs inside the save transaction, so the second save gets a 409.
- **Searching for someone who's already in an overlapping shift:** they still appear in the results, marked "Schedule conflict".

Extra:

- A time that doesn't exist (01:30 on the March change day) is rejected.
- An hour that happens twice (01:30 in October) uses the first one.
- A shift exactly 16h long is allowed.
- A break that crosses midnight is allowed.
- A shift that crosses into the next month is counted in the month it starts.
- The same person can't be added twice.
- Ticking "Open shift" clears the assignees.
- Two managers editing the same shift: the later save gets `STALE_VERSION` instead of overwriting.
- After a save, the week, month and search data reload.
- The week is in the URL (`?week=2026-12-21`), so Back and links work.
- The notes limit counts an emoji as one character.

## Steps

One branch and one pull request each.

1. **`feat/design-system-screens`**
   - This plan, saved as `docs/plan.md`.
   - Light-theme tokens from Figma in `src/styles/tokens.css`.
   - Radix-based building blocks in `src/components/ui`: button, input, checkbox, select, drawer, avatar, badge, toast.
   - Side navigation, the week view and the drawer in `src/features`, using React Hook Form and Zod.
   - Everything runs on mock data shaped exactly like the API's responses, through TanStack Query, with a way to switch between UI states: loading, empty, error, and the save errors.
   - No business rules yet. The form only checks that the fields it needs are filled in.
2. **`feat/shifts-api`**
   - The time, cost and budget rules as pure functions with Vitest tests, and the form rules in the shared Zod schema.
   - Drizzle tables, migrations and seed data.
   - The Route Handlers with the server checks.
   - Swap the mock layer for the Route Handlers.
   - Vitest tests for the checks and the handlers.
   - Apply the migrations to Turso.
3. **`test/e2e-and-readme`**
   - Playwright tests for these flows: create a shift, an overnight shift, edit and re-publish, Publish blocked by a conflict, the over-budget warning, moving between weeks, and error and retry.
   - A README with the setup, the decisions above and the trade-offs.

## Out of scope

Staff view, month view, the Status, Team and advanced filters, dark mode, logging in, and deleting a shift. If there's time at the end, the Status and Team filters, the dark theme from the same tokens, or deleting a shift (the design has a bin icon) can be added.
