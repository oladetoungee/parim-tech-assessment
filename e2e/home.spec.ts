import { expect, test } from "@playwright/test";

test("home page shows the week's shifts", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Shifts/ })).toBeAttached();
  await expect(page.getByRole("button", { name: "New shift" }).last()).toBeVisible();
});

test("health check reaches the database", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  expect(await res.json()).toEqual({ ok: true, database: "local" });
});
