# Plan: schedule table for employees

A simple interface for managers to plan who works when each month, replacing a shared spreadsheet. One desktop screen shows the whole team's month and stops impossible bookings.

Design: Figma "Schedule table for employees" (main table `104:5580`, popover `104:7688`).

## Decisions
- Full day follows the brief (09:00–17:00), not the design's 8:00–16:00.
- Every booked day counts toward hours, weekends included.
- The category filter hides chips only. Row totals and the summary strip stay the same.
- API lives under `/api`.
- Remote and Full day are separate categories with the same 8 hours. Changing one to the other is a normal edit.
- Left out from the design: top nav, breadcrumb, Updates button, Filters panel, row checkboxes, pagination, hours per week, current-time line.

## Data model
- **Team:** `id`, `name` (unique).
- **Employee:** `id`, `teamId` (FK), `name`, `handle` (unique), `photoUrl?` (initials if missing), `contractedHours?` (null means no contract).
- **Entry:** `id`, `employeeId` (FK, cascade delete), `category`, `startDate`, `endDate`, `note?`.
  - Dates are `YYYY-MM-DD` text, with no time zones.
  - The database checks `endDate >= startDate`. Index on (`employeeId`, `startDate`).
- **Category:** fixed list in code with key, label, hours per day, work or time off, and colour token.

| Category | Hours per day | Counts as |
|---|---|---|
| Full day | 8 (09:00–17:00) | work |
| Morning | 4 (08:00–12:00) | work |
| Evening | 4 (16:00–20:00) | work |
| Remote | 8 | work |
| Vacation | 0 | time off |

## API
| Endpoint | Rule | Errors |
|---|---|---|
| `GET /api/schedule?month=YYYY-MM` | Teams, employees with month hours and over-contract flag, entries touching the month, summary by category | 400 bad month |
| `POST /api/entries` | 3 blocking rules, then 201 with the entry and any over-contract warning | 400 bad shape, 404 unknown employee, 422 `{field, message}` |
| `PATCH /api/entries/:id` | Same rules; the overlap check skips the entry itself | 400, 404, 422 |
| `DELETE /api/entries/:id` | 204 | 404 |

**Blocking rules** (422, message next to the field):
1. End date is on or after start date (`endDate`).
2. At most 14 days, counting both ends (`endDate`).
3. No overlap with the same person's entries, vacation included (`startDate`).

**Rule 5:** over contracted hours saves and shows a warning on the row. A cross-month entry counts its days in the month they fall in.

## Screen
- Title with month and year, previous/next arrows, 12 month tabs.
- Summary strip: month total, and a bar split by category.
- Category chips with ✕, and a "Category:" multi-select. Filtering happens in the browser.
- Table: fixed name column, days scroll sideways, team header rows, weekends shaded, today highlighted.
- Row: photo or initials, name, @handle, "132 / 160h" with a warning when over contract, or "No contract".
- Entry: chip coloured by category; a multi-day entry is one bar.
- Click an entry: popover with category, hours, dates and person, plus edit, delete (with confirm) and close.
- Click an empty cell: add dialog with person, category, start date, end date and optional note, with person and date filled in.

## UI states
- **Loading:** skeleton table.
- **Empty:** a month with no entries shows everyone with empty cells. No categories selected shows "Nothing selected".
- **Error:** a load error shows a message with Reload. A save error shows next to the field.
- **Success:** dialog closes and the table refreshes.
- **Disabled:** Save is disabled while saving or while the form is invalid.

## Edge cases
- Remote and Full day are different categories with the same hours (from the board).
- The person with no contract shows "No contract" and never gets the warning.
- A cross-month entry is cut off at the month edge, and its hours split between the months.
- The overlap check includes vacation.
- Editing an entry never conflicts with itself. Moving it to another person checks that person's entries.
- 14 days passes, 15 fails.
- February and leap years get the right number of days.
- A one-day entry is a chip, a longer one is a bar.
- Clicking under a bar opens that bar's popover.
- A missing photo shows initials. Long names are truncated.

## Steps (one branch and one pull request each)
1. **`feat/schedule-screens`:** this plan, tokens from the design, Radix parts, and the full screen on mock data with no business rules.
2. **`feat/schedule-api`:** Drizzle schema, migration and seed. The rules as pure functions with unit tests, and the 4 endpoints.
3. **`test/schedule-e2e`:** connect the UI to the API with TanStack Query, README, and Playwright tests for the main flow and the 3 blocking rules.

## Next steps (not in the build)
Retries, idempotency keys, version checks for edits made at the same time, sign-in and roles, an audit log, mobile layout.
