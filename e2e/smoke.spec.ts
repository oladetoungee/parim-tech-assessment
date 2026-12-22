import { expect, test } from "@playwright/test";

test("home opens the expenses page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/expenses/);
  await expect(page.getByRole("heading", { level: 1, name: "Expenses" })).toBeVisible();
});

test("health check reaches the database", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual({ status: "ok" });
});
