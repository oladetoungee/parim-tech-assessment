import { expect, test, type Page } from "@playwright/test";

/* The main flow from doc/plan.md and the 3 blocking rules, through the real UI, API and database.
   Every entry is booked for Owen Clarke (no contract) early in the current month, away from his seeded day 15. */

const PERSON = "Owen Clarke";
const NOTE = "e2e";
const month = new Date().toISOString().slice(0, 7);
const day = (n: number) => `${month}-${String(n).padStart(2, "0")}`;

// Removes what a test booked, even when it failed halfway.
test.afterEach(async ({ request }) => {
  const schedule = await (await request.get(`/api/schedule?month=${month}`)).json();
  for (const entry of schedule.entries.filter((e: { note: string | null }) => e.note === NOTE)) {
    await request.delete(`/api/entries/${entry.id}`);
  }
});

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Month summary" })).toBeVisible();
});

async function openAddDialog(page: Page, start: number) {
  await page.getByRole("button", { name: `Add entry for ${PERSON} on ${day(start)}` }).click();
  const dialog = page.getByRole("dialog", { name: "Add entry" });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function fillEntry(page: Page, category: string, start: number, end: number) {
  const dialog = page.getByRole("dialog", { name: /entry$/ });
  await dialog.getByLabel("Category").click();
  await page.getByRole("option", { name: category }).click();
  await dialog.getByLabel("Start date").fill(day(start));
  await dialog.getByLabel("End date").fill(day(end));
  await dialog.getByLabel("Note (optional)").fill(NOTE);
}

const bar = (page: Page, category: string, start: number, end: number) =>
  page.getByRole("button", { name: `${category}, ${PERSON}, ${day(start)} to ${day(end)}` });

test("add, see, edit and delete an entry", async ({ page }) => {
  // Add from an empty cell: person and date come filled in.
  const dialog = await openAddDialog(page, 2);
  await expect(dialog.getByLabel("Person")).toHaveText(PERSON);
  await expect(dialog.getByLabel("Start date")).toHaveValue(day(2));
  await fillEntry(page, "Remote", 2, 4);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();

  // The table refreshes from the API and shows one bar across the 3 days.
  await expect(bar(page, "Remote", 2, 4)).toBeVisible();

  // The popover shows the details.
  await bar(page, "Remote", 2, 4).click();
  const details = page.getByRole("dialog").filter({ hasText: "8h a day" });
  await expect(details).toContainText(PERSON);
  await expect(details).toContainText(NOTE);

  // Edit: change the category, keep the dates.
  await details.getByRole("button", { name: "Edit entry" }).click();
  const edit = page.getByRole("dialog", { name: "Edit entry" });
  await edit.getByLabel("Category").click();
  await page.getByRole("option", { name: "Evening" }).click();
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await expect(bar(page, "Evening", 2, 4)).toBeVisible();
  await expect(bar(page, "Remote", 2, 4)).toHaveCount(0);

  // Delete with confirm.
  await bar(page, "Evening", 2, 4).click();
  await page.getByRole("button", { name: "Delete entry" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Delete this entry?" });
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(confirm).toBeHidden();
  await expect(bar(page, "Evening", 2, 4)).toHaveCount(0);
});

test("rule 1: the end date cannot be before the start date", async ({ page }) => {
  const dialog = await openAddDialog(page, 5);
  await fillEntry(page, "Full day", 5, 4);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByLabel("End date")).toHaveAccessibleDescription("End date must be on or after the start date.");
  await expect(dialog).toBeVisible();
});

test("rule 2: an entry is at most 14 days", async ({ page }) => {
  const dialog = await openAddDialog(page, 1);
  await fillEntry(page, "Full day", 1, 15);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByLabel("End date")).toHaveAccessibleDescription("An entry can be at most 14 days.");
  await expect(dialog).toBeVisible();
});

test("rule 3: entries for one person cannot overlap, vacation included", async ({ page }) => {
  const first = await openAddDialog(page, 6);
  await fillEntry(page, "Vacation", 6, 7);
  await first.getByRole("button", { name: "Save" }).click();
  await expect(bar(page, "Vacation", 6, 7)).toBeVisible();

  const second = await openAddDialog(page, 8);
  await fillEntry(page, "Morning", 7, 8);
  await second.getByRole("button", { name: "Save" }).click();
  await expect(second.getByLabel("Start date")).toHaveAccessibleDescription(
    "This overlaps another entry for this person.",
  );
  await expect(second).toBeVisible();
});
