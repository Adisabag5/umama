import { expect, test } from "@playwright/test";

// The public menu page. Read-only: nothing here writes to the database.

test("an address without a language opens the Hebrew page, right to left", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/he$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "he");
});

test("the language switch opens the English page, left to right", async ({ page }) => {
  await page.goto("/he");
  await page.getByRole("link", { name: "Switch to English" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { level: 1, name: "Umama" })).toBeVisible();
});
