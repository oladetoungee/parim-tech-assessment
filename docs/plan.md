# Plan: monthly work rota

A manager plans the month's work rota. This replaces a Google Sheet with a screen that updates live and refuses shifts that break the rules.

This plan covers the decisions made, the data model, the API, the UI states, the edge cases, where files go, and the three steps the work is split into. No code is written yet.

## 1. Sources and how they disagree

There are three sources: the written brief, the Figma design ("schedule table for employees"), and the edge cases on the planning board. Where they disagree, **the brief wins on behaviour and the design wins on look**.

| Topic | Brief | Design | Decision |
| --- | --- | --- | --- |
| Device | Tablet | 1440px desktop | Design. Build the 1440px desktop screen as drawn. No tablet-first layout. |
| What a shift is | One shift per employee per day, shown in that day's cell | Bars that span several days | Brief. One chip per cell. No multi-day bars. |
| Times | Free start and end time | Fixed categories: Full day, Morning, Evening, Vacation, Remote | Free times. The category is worked out from the times, so it can never disagree with them (section 3.4). |
| Remote | Not mentioned | A category | A stored `location` field: on-site or remote. |
| Vacation | Not mentioned | A category | Out of scope. It is an absence, not a shift. |
| Break, note | Both on a shift | Neither shown | Both in the form. The note shows in the shift popover. |
| Hours | Each row shows total hours next to contracted hours | Only a summary strip for everyone | Both. Row totals sit under the employee's name; the summary strip stays above the table. |
| Add and edit | Click an empty cell to add, click a shift to edit or delete | Only a read-only popover with edit and delete icons | Popover as designed. Add and edit open a drawer with the form, which the design does not show. |
| Overnight shifts | Allowed, count on the start day | Not shown | Not supported. Every shift starts and ends on the same day, because the design has no way to show one that does not. |
| Errors, loading, empty, warning | Required | Not shown | Filled in during step 1, using only the design's tokens and components (section 5). |
| Teams | Not mentioned | Employees grouped under team rows | In scope: a `teams` table, read-only. |
| Month switch | Switch between months | Month tabs plus previous and next arrows | As designed. |
| Shift type filter | Not mentioned | Filter chips and a Category dropdown | In scope, client-side only. |
| Top navigation | Not mentioned | Dark red bar with logo and links | In scope as static decoration. Links go nowhere. |

Left out on purpose: overnight shifts, sign-in, adding or editing employees and teams, vacation, the Department, Country and Status filters, the Updates button, search, pagination, row checkboxes, the current-time line, drag and drop, live sync between browsers, dark mode, more than one time zone.

## 2. Decisions that shape everything else

1. **One time zone.** The whole rota runs in `Europe/Tallinn`. Dates and times are wall-clock values in that zone. The device's own zone is ignored.
2. **No overnight shifts.** A shift starts and ends on the same day, so the end time must be later than the start time and the latest end is 23:59. This departs from the brief, which allows a shift to cross midnight.
3. **Shift length is real elapsed time.** It is measured between two instants in `Europe/Tallinn`, so shifts on the two clock-change mornings a year come out right.
4. **A shift belongs to its date.** All of its hours count for that day and that month.
5. **Breaks are unpaid.** Hours that count toward the monthly total are shift length minus break.
6. **Contracted hours are per month** and can be empty.
7. **Edits carry a version.** Two managers cannot silently overwrite each other (section 4.5).
8. **One Zod schema** defines a shift's input. The form and the Route Handlers both use it.

## 3. Data model

SQLite through libSQL, defined in Drizzle. Three tables.

### 3.1 Tables

**teams**

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | integer | primary key |
| `name` | text | not null, unique |
| `sort_order` | integer | not null |

**employees**

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | integer | primary key |
| `team_id` | integer | not null, references `teams.id`, on delete restrict |
| `name` | text | not null |
| `handle` | text | nullable, unique |
| `contracted_minutes` | integer | nullable; check: null or greater than 0 |
| `sort_order` | integer | not null |

`contracted_minutes` is the contracted time per month. Null means no contracted hours.

**shifts**

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | integer | primary key |
| `employee_id` | integer | not null, references `employees.id`, on delete cascade |
| `date` | text | not null, `YYYY-MM-DD`; check on format |
| `start_time` | text | not null, `HH:MM` 24-hour; check on format |
| `end_time` | text | not null, `HH:MM` 24-hour; check on format and `end_time > start_time` |
| `break_minutes` | integer | not null, default 0; check: 0 or more |
| `location` | text | not null, default `onsite`; check: `onsite` or `remote` |
| `note` | text | nullable, at most 500 characters |
| `version` | integer | not null, default 1; goes up by 1 on every update |
| `created_at` | integer | not null, Unix milliseconds |
| `updated_at` | integer | not null, Unix milliseconds |

Indexes: unique on (`employee_id`, `date`), which enforces one shift per employee per day; plain index on `date` for the month query.

### 3.2 Relationships

- A team has many employees. An employee belongs to exactly one team.
- An employee has many shifts. A shift belongs to exactly one employee and cannot move to another.
- An employee has at most one shift per date.

### 3.3 What the database enforces and what the server enforces

The database enforces shape: formats, allowed values, end after start, foreign keys and one shift per employee per day. The server enforces everything that needs time-zone maths or a second row: break shorter than the shift, the 12-hour limit and the 11-hour rest. The unique index is the backstop if two creates race.

### 3.4 Types

```ts
type IsoDate = string;   // "2026-12-21"
type IsoMonth = string;  // "2026-12"
type TimeOfDay = string; // "14:30", 24-hour

type Location = "onsite" | "remote";
type ShiftCategory = "fullDay" | "morning" | "evening" | "remote";

// What the form sends. Defined once as a Zod schema; this type is inferred from it.
type ShiftInput = {
  employeeId: number;
  date: IsoDate;
  startTime: TimeOfDay;
  endTime: TimeOfDay;     // later than startTime, same day
  breakMinutes: number;   // whole number, 0 or more
  location: Location;
  note: string | null;    // trimmed, empty becomes null, at most 500 characters
};

// What the API returns. The last two fields are worked out, never stored.
type Shift = ShiftInput & {
  id: number;
  version: number;
  paidMinutes: number;    // real length minus break
  category: ShiftCategory;
};

type EmployeeRow = {
  id: number;
  name: string;
  handle: string | null;
  contractedMinutes: number | null;
  workedMinutes: number;  // sum of paidMinutes for the month
  overByMinutes: number;  // 0 when within contract or when there is no contract
  shifts: Shift[];
};

type TeamGroup = { id: number; name: string; employees: EmployeeRow[] };

type Schedule = {
  month: IsoMonth;
  timeZone: "Europe/Tallinn";
  teams: TeamGroup[];
  summary: { totalMinutes: number; byCategory: Record<ShiftCategory, number> };
};

type Warning = {
  code: "over_contracted_hours";
  employeeId: number;
  month: IsoMonth;
  workedMinutes: number;
  contractedMinutes: number;
  overByMinutes: number;
};

type ShiftSaved = { shift: Shift; warnings: Warning[] };

type FieldError = { field: keyof ShiftInput | "version"; code: string; message: string };

type ApiError = {
  error: { code: string; message: string; fields?: FieldError[]; current?: Shift };
};
```

**Category**, checked in this order. These are the design's four working categories:

1. `remote` if the location is remote.
2. `fullDay` if it is 6 hours or longer.
3. `morning` if it starts before 12:00.
4. `evening` otherwise.

## 4. API

Route Handlers under `/api`. The brief writes the paths without the prefix; the behaviour is the same. All bodies are JSON.

### 4.1 Rules the server checks

| # | Rule | Result | Field | Error code |
| --- | --- | --- | --- | --- |
| 1 | End must be after start. | Blocks | `endTime` | `end_not_after_start` |
| 2 | A shift that crosses midnight counts on the day it starts. | Dropped: there are no overnight shifts, so rule 1 has no exception | | |
| 3 | One shift per employee per day. | Blocks | `date` | `shift_exists` |
| 4 | The break must be shorter than the shift. | Blocks | `breakMinutes` | `break_too_long` |
| 5 | A shift cannot be longer than 12 hours. Exactly 12 is allowed. | Blocks | `endTime` | `shift_too_long` |
| 6 | At least 11 hours of rest between the end of one shift and the start of the next. Exactly 11 is allowed. | Blocks | `startTime` if the shift before is too close, `endTime` if the shift after is | `rest_too_short` |
| 7 | Going over contracted hours is allowed. | Saves and returns a warning | | `over_contracted_hours` |

Notes on the rules:

- Rule 5 measures start to end, before the break is taken off.
- Rule 6 checks the employee's shifts on the day before and the day after, across month and year boundaries. With one shift per day, no other day can be closer than 11 hours. On an edit the shift is not compared with itself. The message names the other shift, for example "Only 8h rest after the shift ending 23:00 on 12 Dec".
- Rule 7 looks at the state after the save, not the change: if the employee's month total is above their contract, the warning comes back, even when the edit made the total smaller. No contract means no warning.
- A time that does not exist on the spring clock-change morning is rejected on its own field with `nonexistent_time`.

The order of checks is: request shape, then the shift exists, then the version, then rules 1, 4 and 5 together, then rule 3, then rule 6. Errors found in the same stage are returned together so the form can mark every field at once.

Rules 3 and 6 and the write itself run in one write transaction, so two requests cannot both pass the check and both save.

### 4.2 Errors

Every error has the same shape: `{ "error": { "code", "message", "fields"? , "current"? } }`.

| Status | `error.code` | When | Extra |
| --- | --- | --- | --- |
| 400 | `invalid_request` | Body is not JSON, a field is missing or the wrong type, `month` is malformed | `fields` when a field is at fault |
| 404 | `not_found` | The shift or the employee does not exist | |
| 409 | `shift_exists` | Rule 3 | `fields` with `date` |
| 409 | `version_conflict` | The shift changed since the client loaded it | `current`: the shift as it is now |
| 422 | `rule_violation` | Rules 1, 4, 5, 6 or a time that does not exist | `fields`, one entry per broken rule |
| 500 | `internal_error` | Anything unexpected. No detail is leaked. | |

### 4.3 Endpoints

**`GET /api/schedule?month=2026-12`**

Returns `Schedule`: every team in order, every employee in order with their contracted minutes, month total and overage, and every shift whose `date` is in that month. Employees with no shifts are still listed.

- 200 with `Schedule`.
- 400 `invalid_request` if `month` is missing or not `YYYY-MM`.
- Never cached: it waits for the request before reading.

**`POST /api/shifts`**

Body: `ShiftInput`. Creates a shift at version 1.

- 201 with `ShiftSaved`. `warnings` is empty or holds rule 7.
- 400 `invalid_request`, 404 `not_found` (employee), 409 `shift_exists`, 422 `rule_violation`.

**`PATCH /api/shifts/:id`**

Body: `version` (required) plus any of `date`, `startTime`, `endTime`, `breakMinutes`, `location`, `note`. `employeeId` cannot change. The rules run against the shift as it would be after the change.

- 200 with `ShiftSaved`; `version` is one higher. Warnings are for the month the shift is in after the change.
- 400 `invalid_request`, 404 `not_found`, 409 `version_conflict`, 409 `shift_exists` (moved onto a taken day), 422 `rule_violation`.

**`DELETE /api/shifts/:id?version=3`**

- 204 with no body.
- 400 `invalid_request` (version missing), 404 `not_found` (already deleted), 409 `version_conflict`.

**`GET /api/health`** already exists and stays as it is.

### 4.4 How the client uses it

- TanStack Query holds the schedule under the key `["schedule", month]`.
- After any successful create, update or delete, that month is refetched (and the old month too when a shift moves month). Totals, categories and the summary always come from the server, so the client never recomputes them.
- The board refetches when the window regains focus, and after any 404 or 409.

### 4.5 Two managers at once

| Situation | What happens |
| --- | --- |
| Both add a shift to the same empty cell | The first saves. The second gets 409 `shift_exists` on the date, the drawer stays open, and the board reloads to show the other shift. |
| Both edit the same shift | The first saves. The second gets 409 `version_conflict`. The drawer shows "This shift was changed by someone else", offers the latest values, and keeps what the manager typed until they choose. |
| One edits while the other deletes | The edit gets 404. A message says the shift was deleted and the board reloads. |
| One deletes a shift the other already changed | 409 `version_conflict`; the popover shows the latest shift and asks again. |

## 5. UI

### 5.1 Layout

One route, `/`, with the month in the URL: `/?month=2026-12`. Without it, the current month in `Europe/Tallinn` is used. A malformed month falls back to the current month.

Top to bottom, following the design:

1. Navigation bar (static).
2. Month title with previous and next buttons, and the twelve month tabs.
3. Summary strip: total hours for the month, a bar split by category, and how many people are over their contract.
4. Category filter chips.
5. The table. The first column is sticky and shows team rows, and for each employee the name, handle and "152h / 160h". The header row is sticky and shows one column per day with weekday, with today highlighted and weekends shaded. The body scrolls sideways.
6. Each cell is a button: an empty cell opens the add drawer; a shift chip opens the popover with the times, break, location, note, and Edit and Delete.

The drawer holds the form: employee and date (read-only when adding from a cell, date editable when editing), start, end, break, location, note. Under the times it shows the length live: "8h, 7h 30m paid".

### 5.2 States

| State | What the manager sees |
| --- | --- |
| Loading | Skeleton rows in the table and the summary strip. The month controls stay usable. |
| Empty month | Employees listed, all cells empty, a line above the table: "No shifts in December yet. Tap a cell to add one." |
| No employees | A centred message instead of the table. |
| Error loading | A message in place of the table with a Retry button. The month controls stay usable. |
| Filtered to nothing | "No shifts match these filters" with a Clear filters button. |
| Saving | The Save button shows progress, the form fields and Delete are disabled, the drawer stays open. No double submit. |
| Saved | Drawer closes, focus returns to the cell, a toast confirms, the row total updates. |
| Blocked save | Drawer stays open. Each broken field shows its message underneath, a short summary sits at the top of the form, and focus moves to the first broken field. |
| Saved with over-hours warning | Drawer closes. A warning toast says "Saved. Ashley Brown is now 6h over contracted hours." The row total turns to the warning colour with an icon and stays that way while the total is over. |
| Conflict | See section 4.5. |
| Save failed (network or 500) | Drawer stays open with everything typed kept, a message at the top and the Save button ready to retry. |
| Deleting | A confirm dialog, then progress on the button. On failure the dialog stays with a message. |
| Disabled | Save is disabled while saving. Previous, next and the tabs are never disabled; switching month while loading cancels the old request. |
| No contracted hours | The row shows "152h / no contract" and never turns to the warning colour. |

Colour is never the only signal: categories have a text label, and warnings and errors have an icon and text. Messages are announced to screen readers. Everything works with a keyboard.

### 5.3 Design system (step 1)

- Tokens in `src/styles/tokens.css`, taken from the Figma file: colours (the dark red header gradient, the five category colours with a tint and a border each, neutrals, focus, danger, warning, success), DM Sans with the file's text sizes (12/18, 14/20, 18/28 and the heading sizes), radius, shadow, and the table sizes (day column 65px, row 60px, name column 300px). The starter colours from the setup step are replaced.
- Everything the design does not draw (the drawer, the form fields, the toast, the confirm dialog, the skeleton, the error and warning styles, the row totals) is built from the same tokens: its type sizes, spacing, radius, shadow and colours. The only new tokens are a warning colour and an error colour, chosen to sit with the design's palette.
- Primitives in `src/components/ui`, built on Radix where they are interactive: Button, IconButton, Drawer (Dialog), Popover, ConfirmDialog (AlertDialog), Toast, Field (label, hint, error), TextInput, TimeInput, NumberInput, Textarea, SegmentedControl (ToggleGroup, for location), Chip, Skeleton, Avatar (initials).

## 6. Edge cases

**From the brief**

| Case | Handling |
| --- | --- |
| Night shift crossing into the next month | Cannot happen: there are no overnight shifts. What remains is the rest rule across the boundary: a shift on the last day of a month is still compared with the shift on the first day of the next, including 31 December into the new year. |
| Two managers editing the same person's day | Section 4.5. |
| Clock change in March | On the last Sunday of March the clocks jump from 03:00 to 04:00. A 01:00 to 09:00 shift that morning is 7 real hours, and counts as 7. A time between 03:00 and 03:59 does not exist and is rejected on its field. The rest before a shift that day is one hour shorter than the clock suggests. |
| Clock change in October | On the last Sunday of October the clocks go from 04:00 back to 03:00. A 01:00 to 09:00 shift that morning is 9 real hours. A 00:00 to 12:00 shift is 13 real hours and is blocked by the 12-hour rule. A time between 03:00 and 03:59 happens twice; the first one is used. |
| Someone with no contracted hours | Stored as null. The row shows no target, and rule 7 never fires. |

**From the board**

| Case | Handling |
| --- | --- |
| Overnight shifts are not in the design | Not supported (decision 2 in section 2). An end time at or before the start time is a rule 1 error. |
| Shift type is not well classified in the design | Stored location plus a category worked out from the times (section 3.4). |
| The design is silent on attributes | Section 1 lists each gap and the choice made. |

**Extra ones**

| Case | Handling |
| --- | --- |
| Start equals end, or end before start | Rule 1 error on the end time. |
| A shift meant to end at midnight | The latest end is 23:59. |
| Exactly 12 hours, exactly 11 hours of rest | Both allowed. |
| Break of 0 | Allowed. A break equal to or longer than the shift is rule 4. |
| Edit moves a shift onto a day that has one | 409 `shift_exists` on the date. |
| Edit moves a shift to another month | Both months are refetched; the warning is for the new month. |
| Employee already over hours, edit makes it less but still over | The warning still comes back. |
| Months of 28, 29, 30 and 31 days | The columns come from the calendar, not a fixed count. |
| "Today" near midnight | Worked out in `Europe/Tallinn`, not the device's zone. |
| Past months | Editable. Nothing is locked. |
| Double tap on Save | The button is disabled while saving. |
| Stale screen | Refetch on window focus, after every save, and after any 404 or 409. |
| Note with only spaces | Trimmed to empty and stored as null. |
| A long note or a long name | The chip and the name column cut the text short; the popover shows it in full. |
| Many employees | No pagination. The table scrolls. Fine for the dozens a rota has. |

## 7. Where files go

```
docs/plan.md                      this file
drizzle/                          generated SQL migrations, including the employee seed
e2e/                              Playwright specs (step 3)
src/
  app/
    page.tsx                      the rota page; reads ?month and renders the board
    api/
      schedule/route.ts           GET /api/schedule
      shifts/route.ts             POST /api/shifts
      shifts/[id]/route.ts        PATCH and DELETE /api/shifts/:id
  components/
    ui/                           design system primitives (section 5.3)
    schedule/
      schedule-board.tsx          client component: query, states, layout
      schedule-header.tsx         month title, arrows, month tabs
      schedule-summary.tsx        summary strip
      schedule-filters.tsx        category chips
      schedule-table.tsx          sticky column, day header, rows
      employee-cell.tsx           name, handle, hours against contract
      shift-chip.tsx              one shift in a cell
      shift-popover.tsx           details with Edit and Delete
      shift-drawer.tsx            add and edit form
      app-nav.tsx                 static navigation bar
  db/
    schema.ts                     teams, employees, shifts
    queries.ts                    schedule for a month, neighbours of a shift, writes
    seed.ts                       demo shifts for local use (pnpm db:seed)
  lib/
    schedule/
      schema.ts                   the one Zod schema: ShiftInput, patch, month
      types.ts                    the types in section 3.4
      time.ts                     Europe/Tallinn maths: instants, length, month days
      category.ts                 category from a shift
      totals.ts                   month totals, overage, summary
      rules.ts                    rules 1 and 3 to 7 as pure functions
      errors.ts                   error codes and messages
    api/
      client.ts                   typed fetch helpers and ApiError
      respond.ts                  server helpers that build error responses
    mock/schedule.ts              fixtures for step 1, removed in step 2
```

Unit tests sit next to each file in `src/lib/schedule` as `*.test.ts`.

## 8. The three steps

One branch and one pull request each. Commits are one line. I do not merge.

### Step 1: design system and screen on mock data

Branch `feat/schedule-screen`. Pull request "feat: schedule screen on mock data".

- Replace the starter tokens with the ones from Figma and switch the font to DM Sans.
- Build the primitives in `src/components/ui`.
- Build every schedule component and the page, fed by `src/lib/mock/schedule.ts` through the same query key the API will use.
- Write `types.ts`, `schema.ts`, `time.ts`, `category.ts` and `totals.ts` with unit tests. The form validates with the Zod schema and checks rules 1, 4 and 5 as you type.
- Every state in section 5.2 is reachable on mock data: loading, empty, error with retry, saving, blocked, saved, saved with warning.
- Mock saves change in-memory data only.

Done when: the screen matches the design at 1440px, all states can be shown, and lint, types, the token guard, unit tests and build pass.

### Step 2: API and connecting the front end

Branch `feat/schedule-api`. Pull request "feat: schedule api wired to the screen".

- Drizzle schema, the first migration, and a data migration that seeds the teams and employees from the design. That way a new database gets its people without anyone needing the Turso secrets locally.
- `pnpm db:seed` adds demo shifts to the local file only.
- `rules.ts` and `queries.ts`, with unit tests for every rule, both clock-change mornings, rest across a month boundary and the exact-limit cases.
- The four Route Handlers with the errors in section 4.2, including the version check and the write transaction.
- Swap the mock for real fetches, wire server errors onto form fields, add the conflict handling in section 4.5, and delete `src/lib/mock`.
- Migrations run only through `pnpm db:migrate`, by hand. Nothing calls it: not the build, not the dev server, not a preview deployment.

Preview and Production share one Turso database. That means:

- The owner runs `pnpm db:migrate` against Turso once for this step. Until then the preview link for this pull request has no tables and the schedule shows its error state.
- Anything saved on a preview link is live data.
- A migration must not break the version already in production, because both read the same tables. This step only adds tables, so it is safe.
- Locally, run `pnpm db:migrate` once after cloning to create the tables in `local.db`.

Done when: the manager can add, edit and delete on the preview link, every rule blocks or warns as in section 4.1, and all checks pass.

### Step 3: Playwright tests and README

Branch `test/schedule-e2e`, so CI runs Playwright. Pull request "test: end-to-end rota tests and readme".

Tests run on desktop Chromium at 1440px against a file database, each in its own far-off month so they do not collide. The Playwright job in CI gets an explicit `pnpm db:migrate` step before the tests, since nothing else creates the tables; it only ever touches the CI file database.

- Load a month, switch month with the arrows and the tabs, and see the URL change.
- Add a shift from an empty cell; edit it; delete it.
- Each blocking rule shows its message on the right field: end not after start, second shift on a day, break too long, over 12 hours, under 11 hours of rest.
- Going over contracted hours saves and shows the warning on the toast and the row.
- A shift on the first day of a month is blocked when it leaves under 11 hours of rest after the shift on the last day of the month before.
- Two browser contexts edit the same shift: the second sees the conflict message.
- Loading, empty month, and error with retry, using a delayed and a failed response.
- Add a shift using only the keyboard.
- The category filter hides and shows shifts.

README: what the app is, the live link, how to run and test it, the decisions in section 2, how the brief and design differ and what was chosen, and what was left out.

Done when: Playwright passes in CI on the pull request and the README lets a stranger run the app and understand the choices.
