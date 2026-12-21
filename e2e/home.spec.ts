import { expect, test } from "@playwright/test";

test("the home page opens the shifts screen", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/shifts/);
  await expect(page.getByRole("heading", { name: "Shifts" })).toBeAttached();
});

test("health check reaches the database", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  expect(await res.json()).toEqual({ ok: true, database: "local" });
});
