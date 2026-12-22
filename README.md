# Parim · technical assessment

A monthly schedule for managers to plan who works when, replacing a shared spreadsheet. One desktop screen shows the whole team's month and blocks impossible bookings. The full plan is in [doc/plan.md](doc/plan.md).

Next.js (App Router), TypeScript, Tailwind v4, Radix, TanStack Query, React Hook Form + Zod, Drizzle on libSQL (a SQLite file locally, Turso on Vercel). Vitest for the rules, Playwright for the browser.

## Run it
Needs Node 26 and pnpm.

```sh
pnpm install
pnpm db:migrate   # creates local.db
pnpm db:seed      # demo team booked in the current month; skips if already seeded
pnpm dev          # http://localhost:3000
```

## Tests
| Command | What it covers |
|---|---|
| `pnpm test` | The booking rules, dates and database config as pure functions (Vitest). |
| `pnpm test:e2e` | The main flow and the 3 blocking rules in Chromium, through the real UI, API and database. |
| `pnpm lint && pnpm typecheck && pnpm check:tokens && pnpm build` | Lint, types, the design-token guard and the build. |

`pnpm test:e2e` builds the app and starts it on port 3100 with its own database, `e2e.db`, so it can run next to `pnpm dev` without touching `local.db`. Each test books entries for Owen Clarke early in the month and removes them afterwards, even when the test fails.

The browser tests cover:
- **Main flow:** click an empty cell, check that person and date come filled in, save, see the bar on the table, open its popover, change the category, then delete it with confirm.
- **Rule 1:** an end date before the start date shows a message on End date.
- **Rule 2:** a 15-day entry shows a message on End date.
- **Rule 3:** booking over a vacation for the same person shows a message on Start date.

The tests check each error through the field's accessible description, so they also confirm that a screen reader would read the message for that field.

## Decisions
- **Full day is 09:00–17:00**, as in the brief, not the design's 8:00–16:00.
- **Every booked day counts toward hours**, weekends included.
- **The category filter only hides chips.** Row totals and the summary strip stay the same, so filtering never changes what someone is booked for.
- **Remote and Full day are separate categories** with the same 8 hours. Switching between them is a normal edit.
- **Dates are `YYYY-MM-DD` text with no time zones.** A schedule is about calendar days, not moments in time.
- **The rules run on the server.** The form checks the shape (Zod, shared with the API). The API checks the booking rules and returns `422 {field, message}`, and the form shows that message on the field.
- **Over contract saves and warns.** It shows a warning on the row instead of blocking the save.

## Trade-offs
- **One screen, desktop only.** Left out from the design: top nav, breadcrumb, Updates button, Filters panel, row checkboxes, pagination, hours per week and the current-time line.
- **No retries.** A failed load shows Reload, and a failed save shows the error in the dialog. That's simpler, and the manager sees every failure.
- **No version checks.** If two managers edit the same entry, the last save wins.
- **Browser tests run on `test/` branches only** (or by hand from the Actions tab), because they take a few minutes. Unit tests run on every pull request.
- **Browser tests run one at a time** on a production build. That's slower than parallel runs on the dev server, but they don't conflict over the same rows and they run what Vercel serves.

## Edge cases handled
- A person with no contract shows "No contract" and never gets the warning.
- A cross-month entry is cut at the month edge, and its hours split between the months.
- The overlap check includes vacation.
- Editing an entry never conflicts with itself. Moving it to another person checks that person's entries.
- 14 days passes, 15 fails, counting both ends.
- February and leap years get the right number of days.
- A one-day entry is a chip, and a longer one is a bar. Clicking under a bar opens that bar's popover.
- A missing photo shows initials. Long names are truncated.

## With more time
- A keyboard-only browser run: tab through the table, open and save the dialog, and delete with confirm, all without a mouse.
- More browser tests for error states: the load error with Reload, a save failing because the server is down, and the over-contract warning appearing on a row.
- Retries, idempotency keys, version checks for edits made at the same time, sign-in and roles, an audit log, and a mobile layout.

## How work lands here
- `main` is protected. Every change arrives through a pull request from a branch per slice (`feat/...`, `fix/...`, `chore/...`, `test/...`, `docs/...`).
- CI must pass before merging: lint, types, a design-system guard, unit tests, build and commit-message checks. Playwright end-to-end tests run on `test/...` branches, or by hand from the Actions tab.
- Pull requests are squash-merged after review, so `main` reads as one commit per slice.
- Commit messages are one short sentence in Conventional Commits style, for example `feat: create shift drawer`.
