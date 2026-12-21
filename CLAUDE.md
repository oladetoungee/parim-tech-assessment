@AGENTS.md

# Parim

Next.js App Router, TypeScript, pnpm. Tailwind v4, Radix, TanStack Query, React Hook Form + Zod, Drizzle on libSQL. Vitest, Playwright. Deployed on Vercel.

## Folders
- `src/app` routes, layout, `providers.tsx` (TanStack Query)
- `src/style/token.css` every design token (Tailwind default palette is off)
- `src/db` Drizzle schema and client; `config.ts` uses Turso when `VERCEL_ENV` is production or preview, `file:local.db` anywhere else
- `scripts/check-tokens.mjs` design-system guard (`pnpm check:tokens`)
- `e2e` Playwright tests

## Rules
- Build the simplest thing that meets the plan.
- Keep Next.js defaults. Cache Components stay off.
- Every token goes in `src/style/token.css`. No raw colours, Tailwind palette colours, `black`/`white`/`transparent`, or arbitrary values elsewhere.
- One step, one branch, one pull request.
- One-line Conventional Commit message. No co-author lines.
- Short pull request description that follows the template.
- Run `pnpm lint && pnpm typecheck && pnpm check:tokens && pnpm test && pnpm build` before opening a pull request.
- Turso variables exist only on Vercel Preview and Production, so `vercel env pull` does not show them.
