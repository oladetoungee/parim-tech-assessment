# Parim · technical assessment

This repository is built live during the interview. It starts with GitHub conventions only, and the app is set up from an empty folder with Claude Code.

## How work lands here
- `main` is protected. Every change arrives through a pull request from a branch per slice (`feat/...`, `fix/...`, `chore/...`, `test/...`, `docs/...`).
- CI must pass before merging: lint, types, a design-system guard, unit tests, build and commit-message checks. Playwright end-to-end tests run on `test/...` branches, or by hand from the Actions tab.
- Pull requests are squash-merged after review, so `main` reads as one commit per slice.
- Commit messages are one short sentence in Conventional Commits style, for example `feat: create shift drawer`.
