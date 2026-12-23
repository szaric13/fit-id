import { expect, test } from "@playwright/test";
import { expectQualityPage } from "./helpers/page-quality";

const pages = [
  "/",
  "/terms",
  "/privacy",
  "/contact",
  "/design-system",
  "/sign-up",
  "/login",
  "/forgot-password",
  "/reset-password?token_hash=example",
  "/auth/confirm?token_hash=example",
];

for (const path of pages) {
  test(`${path} is accessible and fits the viewport`, async ({ page }) => {
    await expectQualityPage(page, path);
  });
}

test("the primary call to action opens sign-up", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Create your Fit ID" })
    .click();
  await expect(page).toHaveURL("/sign-up");
  await expect(page.getByLabel("Email")).toBeVisible();
});

test("every example brand is marked as coming soon", async ({ page }) => {
  await page.goto("/");
  const brands = page.locator("#brands li");
  await expect(brands).toHaveCount(5);
  for (const brand of await brands.all()) {
    await expect(brand).toContainText("Coming soon");
  }
});

test("an unknown page returns 404", async ({ page }) => {
  const response = await page.goto("/does-not-exist");
  expect(response?.status()).toBe(404);
});
