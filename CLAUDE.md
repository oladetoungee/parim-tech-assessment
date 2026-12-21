# Parim: rule book

Every Claude Code session reads this file first and follows it. If a rule here conflicts with a habit, the rule wins. If the user's prompt conflicts with a rule, do what the user asks and say which rule it bends.

@AGENTS.md

## Stack

- **Next.js 16** with the App Router and the `src/` folder, React 19, Turbopack. Next 16 has breaking changes: read the guide in `node_modules/next/dist/docs/` before using an API you have not used in this repo yet.
- **TypeScript**, strict mode, plus `noUncheckedIndexedAccess`.
- **Tailwind CSS v4**, with tokens in `src/styles/tokens.css` and the default colour palette switched off.
- **Radix primitives** (`radix-ui`) for accessible UI behaviour.
- **React Hook Form + Zod** for forms and validation.
- **TanStack Query** for client-side server state.
- **date-fns** for all date work.
- **Drizzle ORM + SQLite** (`better-sqlite3`), server only.
- **Vitest + Testing Library** for unit tests, **Playwright** for end-to-end tests.
- **pnpm** (version pinned in `packageManager`), Node 24 (`.nvmrc`).
- **ESLint, commitlint, Husky** for checks before code leaves the machine.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm install --frozen-lockfile` | Install exactly what the lockfile says |
| `pnpm dev` | Dev server. The main checkout uses `localhost:3000` |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Generate route types, then `tsc --noEmit` |
| `pnpm check:tokens` | Design-system guard |
| `pnpm test` | Vitest, one run (`pnpm test:watch` to watch) |
| `pnpm build` | Production build |
| `pnpm test:e2e` | Playwright |
| `pnpm db:generate` / `pnpm db:migrate` | Create and apply Drizzle migrations |

CI runs `lint`, `typecheck`, `check:tokens`, `test` and `build` on every pull request, and checks every commit message. Playwright runs in CI only on branches that start with `test/`. Run all of them locally and fix failures before you push. Never skip a hook with `--no-verify`.

## Folder structure

```
src/
  app/            Routes, layouts and route-level files only. Keep pages thin.
  components/
    ui/           Reusable building blocks (button, dialog, field). No business logic.
    <feature>/    Components that belong to one feature.
  features/       Feature logic: hooks, queries, schemas, server actions, per feature.
  lib/            Small shared helpers with no UI.
  db/             Drizzle client (index.ts) and schema (schema.ts). Server only.
  styles/         globals.css and tokens.css. Nothing else.
e2e/              Playwright specs, one file per feature.
scripts/          Repo scripts, such as the design-system guard.
drizzle/          Generated migrations. Do not edit by hand.
```

- Create a folder when the first file needs it, not before.
- Unit tests sit next to the file they test: `thing.tsx` and `thing.test.tsx`.
- Import with the `@/` alias (`@/components/ui/button`), not long relative paths.
- One component per file. File names are kebab-case, components are PascalCase.

## Sessions, branches and pull requests

Several sessions run side by side. Each one works on its own branch, in its own git worktree, and opens exactly one pull request. Follow these steps in order.

### When a session starts

1. **Read `SESSIONS.md`** in the main checkout root. It is the shared log, and it is git-ignored on purpose so every worktree sees the same file. From inside a worktree its path is `$(git rev-parse --path-format=absolute --git-common-dir)/../SESSIONS.md`. Create it if it does not exist. Note what other sessions are working on and which files they have claimed.
2. **Get the latest main:** `git fetch origin`.
3. **Create your worktree and branch from the latest main:**
   `git worktree add -b <type>/<slug> .claude/worktrees/<slug> origin/main`
   The type is one of `feat`, `fix`, `chore`, `test`, `docs`. Use `test/` when the slice is mainly Playwright work, because CI only runs Playwright there.
4. **Install inside the worktree:** `cd .claude/worktrees/<slug> && pnpm install --frozen-lockfile`.
5. **Work only inside that worktree.** Never edit files in the main checkout or in another session's worktree.
6. **Add your entry to `SESSIONS.md`** (format below) before you write code.

### One session, one branch, one pull request

- Every prompt in the same session continues on the same branch and the same worktree. Do not create a second branch or a second pull request for a follow-up prompt.
- Before opening a pull request, check whether one exists: `gh pr view --json url`. If it does, push new commits to it. If not, open one with `gh pr create` and fill in every section of `.github/pull_request_template.md`.
- Never push to `main`. Never merge a pull request. The repository owner merges.
- Never force-push. Bring main in with a merge instead (below), since pull requests are squash-merged anyway.

### Staying up to date with main

At the start of every prompt, and again before you push:

1. Re-read `SESSIONS.md` for updates from other sessions.
2. `git fetch origin`. If `origin/main` has moved, run `git merge origin/main` in your worktree, resolve conflicts, run `pnpm install --frozen-lockfile` if the lockfile changed, and re-run the checks.
3. If you notice main has moved, add a line to `SESSIONS.md` so the other sessions update too.

### SESSIONS.md format

One section per session, newest first. Update your own section at the end of every prompt. Never edit another session's section.

```md
## feat/create-shift-drawer
- Status: in progress | in review | merged
- Worktree: .claude/worktrees/create-shift-drawer
- Port: 3001
- Pull request: <url or "not opened yet">
- Working on: one sentence
- Files claimed: src/components/shift/**, src/features/shifts/**
- Main merged in at: <short sha of origin/main>
- Notes for other sessions: new token `--color-warning`; changed the `Button` props
```

If you need a file another session has claimed, do not edit it. Write a note in your section saying what you need and tell the user.

### Ports

The main checkout runs the app on **`localhost:3000`**. A session worktree picks the next free port from 3001 up, records it in `SESSIONS.md`, and uses it everywhere: `PORT=3001 pnpm dev` and `PORT=3001 pnpm test:e2e`.

## Commits

- Conventional Commits, one short sentence, lower case, no full stop, 72 characters at most: `feat: create shift drawer`.
- No body and no footer. commitlint rejects both, in the Husky `commit-msg` hook and in CI.
- No `Co-Authored-By` line and no "Generated with Claude Code" line, in commits or pull requests. This is switched off in `.claude/settings.json`; do not add them by hand.
- Small commits that each leave the checks passing.

## Design system

1. **Tokens live only in `src/styles/tokens.css`.** It is the single file that may hold a raw value.
2. **No raw colours anywhere else.** No hex, `rgb()`, `hsl()`, `oklch()` or named palette classes. Tailwind's default colours are switched off, so `bg-zinc-50` and `text-white` produce nothing. Use the semantic tokens: `bg-background`, `text-muted-foreground`, `border-border`, `bg-primary`.
3. **No arbitrary values.** No `p-[13px]`, `w-[158px]`, `text-[#333]` or `[mask-type:luminance]`. Use the scale (`p-3`, `w-40`).
4. **No pixel values and no inline `style` props** outside the token file.
5. **If a design needs a value we do not have, add it as a token first**, in `tokens.css`, named for its role (`--color-warning`, not `--color-orange`), then use the token. Mention the new token in `SESSIONS.md` and in the pull request.
6. `pnpm check:tokens` enforces rules 2 to 4. It must pass. Never weaken the script to get a change through; if a rule is wrong, raise it with the user.

## Code quality

- No `any`, no `@ts-ignore`, no `!` to silence the compiler. Narrow the type instead.
- Validate everything that crosses a boundary (forms, URL params, request bodies, env vars) with a Zod schema, and infer the TypeScript type from the schema.
- Server Components by default. Add `"use client"` only where state, effects or browser APIs are needed, and keep those components small.
- Database access goes through `src/db` and only runs on the server.
- Use date-fns for dates. Do not do date arithmetic by hand.
- Keep components small and focused. Extract when something is used twice, not before.
- No dead code, no commented-out code, no `console.log` left behind.
- Comments explain why, not what.
- Do not add a dependency without saying why in the pull request.

## UX

- Design for **tablet first: 1133 × 744**. Check every screen at that size.
- Everything works with the **keyboard alone**: logical tab order, visible focus, Escape closes overlays, focus returns to where it was.
- Use Radix primitives for dialogs, menus, popovers, selects, tabs and tooltips. Do not hand-roll them.
- Every interactive element covers its states: hover, focus-visible, active, disabled, loading and error.
- Every data view covers loading, empty and error, not only the happy path.
- Forms: a visible label on every field, errors next to the field in plain words, and the submit button shows progress and cannot be double-submitted.
- Semantic HTML first, ARIA only when HTML cannot say it. Text contrast is at least 4.5:1. Touch targets are at least 44 × 44.

## Testing

- **Unit (Vitest + Testing Library):** every piece of logic and every component with behaviour gets a test next to it. Test what the user sees and does (`getByRole`, `getByLabelText`, `userEvent`), not implementation details.
- **End to end (Playwright):** every user flow that matters gets a spec in `e2e/`. Tests run at 1133 × 744 and include a keyboard-only pass.
- A bug fix starts with a test that fails for that bug.
- No fixed waits, no tests that depend on each other, no skipped tests left in.
- Before pushing, run: `pnpm lint && pnpm typecheck && pnpm check:tokens && pnpm test && pnpm build`. Run `pnpm test:e2e` too when the change touches a user flow.
- Fill in the "How it was tested" checklist in the pull request honestly. Only tick what you actually did.

## Agents

Three subagents live in `.claude/agents/`. Use them before opening or updating a pull request.

- **code-reviewer:** reviews the diff for correctness, quality, UX and tests. Read-only.
- **design-guardian:** checks tokens, component states and accessibility. Read-only.
- **qa-engineer:** writes Playwright tests in `e2e/`. Never changes application code.

Fix what the reviewers flag as must-fix, or say in the pull request why you did not.
