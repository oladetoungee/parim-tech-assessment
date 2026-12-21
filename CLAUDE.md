# Parim technical assessment

Next.js 16 (App Router, TypeScript strict), pnpm, Tailwind v4, Zod, React Hook Form, TanStack Query, Radix, Drizzle on libSQL, Vitest, Playwright.

## Folders

```
src/app/          routes, layouts, providers
src/components/   shared components (ui/ for Radix-based primitives)
src/db/           Drizzle schema and client (server only)
src/lib/          helpers, env, query client
src/styles/       globals.css and tokens.css
scripts/          check-tokens.mjs
drizzle/          generated migrations
e2e/              Playwright specs
```

Unit tests sit next to the code as `*.test.ts(x)`.

## Rules

- One step, one branch, one pull request. Branch names: `feat/`, `fix/`, `chore/`, `test/`, `docs/`.
- Commits are one line in Conventional Commits style. No body, no co-author lines.
- Pull request descriptions are short and follow `.github/pull_request_template.md`.
- Open the pull request, never merge it. Gbemi merges.
- Run the checks before opening a pull request: `pnpm lint`, `pnpm typecheck`, `pnpm check:tokens`, `pnpm test`, `pnpm build`. Run `pnpm test:e2e` when the step touches a user flow.

## Design tokens

- Every token lives in `src/styles/tokens.css`. Tailwind's default palette is off.
- No raw colors and no arbitrary values (`w-[13px]`, `bg-[#fff]`) anywhere else. `pnpm check:tokens` fails on them.
- Need a new value? Add a token first, then use its utility.

## Database

- Local and CI use the file `local.db`. Production on Vercel uses `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
- Change `src/db/schema.ts`, then run `pnpm db:generate` and `pnpm db:migrate`.
- Import `db` from `@/db/client` in server code only.

@AGENTS.md
