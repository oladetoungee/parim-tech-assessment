# Parim technical assessment

@AGENTS.md

## Stack

- Next.js 16, App Router. Server Components by default, Route Handlers for the API. Cache Components is on.
- TypeScript, strict.
- Tailwind CSS v4 with our own tokens. Radix (`radix-ui`) for dialogs, selects and menus.
- TanStack Query for server data on the client.
- React Hook Form with Zod. One Zod schema per form, shared by the form and the Route Handler.
- Drizzle with SQLite through libSQL: a local file, Turso in production.
- Vitest for rules, Playwright for main flows.
- commitlint and husky. pnpm. Node version comes from `.nvmrc`.
- Hosted on Vercel.

## Folder structure

```
.github/            CI, pull request template, code owners, dependabot
.husky/             git hooks (commit-msg runs commitlint)
drizzle/            SQL migrations: generated ones (pnpm db:generate) and the seed (0001_seed.sql)
e2e/                Playwright specs
scripts/            repo scripts (check-tokens.mjs is the design system guard)
src/
  app/              routes, layouts, Route Handlers (app/api/**/route.ts)
    providers.tsx   client providers (TanStack Query)
  components/       shared components; components/ui for Radix-based primitives, components/layout for the app shell
  features/         feature code; features/shifts holds its components, API client, queries, and server/ for the database reads and writes behind the Route Handlers
  db/
    client.ts       Drizzle client, server only
    config.ts       picks Turso or the local file
    schema.ts       Drizzle tables
  lib/              helpers and Zod schemas; lib/rules for the time, cost and budget rules; lib/server for Route Handler helpers
  styles/
    tokens.css      every design token
  test/             test helpers (db.ts makes a migrated, seeded SQLite file)
```

Unit tests sit next to the code as `*.test.ts(x)`. Import from `src` with `@/`.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | dev server |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | route types, then `tsc --noEmit` |
| `pnpm check:tokens` | design system guard |
| `pnpm test` | Vitest |
| `pnpm test:e2e` | Playwright |
| `pnpm build` | production build |
| `pnpm db:generate` / `pnpm db:migrate` | create and apply migrations to `local.db` |
| `vercel env run -e production -- pnpm db:migrate` | apply migrations to Turso |

Run lint, typecheck, check:tokens, test and build before opening a pull request. CI runs the same five.

## Rules

### Git and pull requests

- One batch of work, one branch, one pull request. Branch names: `feat/...`, `fix/...`, `chore/...`, `test/...`, `docs/...`.
- Commits are one line in Conventional Commits style, for example `feat: create shift drawer`. No body, no footer, no co-author lines. commitlint enforces this.
- Pull request descriptions are short and follow `.github/pull_request_template.md`.
- Never merge a pull request. The owner merges.
- Never push to `main`.
- Playwright runs in CI only on `test/...` branches or by hand.

### Design tokens

- Every token lives in `src/styles/tokens.css`. No `@theme` anywhere else.
- Tailwind's default palette is off. Use token colours only (`bg-primary`, `text-muted`).
- No raw colours (hex, `rgb()`, `oklch()` and so on), no `black`/`white`/`transparent` utilities and no arbitrary values (`w-[13px]`) outside `tokens.css`. If a value is missing, add a token. `pnpm check:tokens` enforces this.

### Database and environment

- Turso is used when `VERCEL_ENV` is `production` or `preview`. Everywhere else the app uses the SQLite file `local.db` (ignored by git). No setup needed.
- `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set in Vercel for Production and Preview only, on purpose, so a plain `vercel env pull` does not show them.
- Never add them to the Vercel Development environment, to `.env` files or to CI.
- Only import `@/db/client` from server code.

### Code

- Server Components by default. Add `"use client"` only where interaction needs it.
- One Zod schema is the single definition of a shape: infer the TypeScript type from it and validate with it on both sides.
- Before using a Next.js API, read its guide in `node_modules/next/dist/docs/`.
