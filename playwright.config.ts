import { defineConfig, devices } from "@playwright/test";

// The browser tests run a production build on their own port and database (e2e.db),
// so they sit beside a running `pnpm dev` and never touch local.db.
const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  // The tests book entries in the same rows, so they run one at a time.
  workers: 1,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm db:migrate && pnpm db:seed && pnpm build && pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { DATABASE_URL: "file:e2e.db" },
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
