import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { expectQualityPage } from "./helpers/page-quality";

for (const path of [
  "/app",
  "/app/fit-id",
  "/app/explore?market=RS&brand=demo-atelier",
  "/app/wardrobe",
  "/app/wardrobe/new",
  "/app/wishlist",
  "/app/history",
  "/app/try-on",
  "/app/settings",
]) {
  test(`${path} is accessible and fits the viewport`, async ({ page }) => {
    await expectQualityPage(page, path);
  });
}

test("navigation opens a section and marks it as current", async ({
  page,
  isMobile,
}) => {
  await page.goto("/app");
  if (isMobile) {
    await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
  }
  const navigation = page.getByRole("navigation", { name: "Application" });
  await navigation.getByRole("link", { name: "Wardrobe" }).click();
  await expect(page).toHaveURL("/app/wardrobe");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Wardrobe");
  if (!isMobile) {
    await expect(
      navigation.getByRole("link", { name: "Wardrobe" }),
    ).toHaveAttribute("aria-current", "page");
  }
});

test("the keyboard can jump over the menu", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    page.locator("#content").getByRole("link").first(),
  ).toBeFocused();
});

test("a signed-in visitor skips the login page", async ({ page }) => {
  await page.goto("/login");
  await expect(page).toHaveURL("/app");
});

test("an unknown app section shows the not-found page", async ({ page }) => {
  const response = await page.goto("/app/does-not-exist");
  expect(response?.status()).toBe(404);
});

test("an open measurement form is accessible", async ({ page }) => {
  await page.goto("/app/fit-id");
  await page.getByRole("button", { name: /^Chest/ }).click();
  await expect(page.getByLabel("Chest (cm)")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
});

test("a product page is accessible and fits the viewport", async ({ page }) => {
  await page.goto("/app/explore?market=RS&brand=demo-atelier");
  const href = await page
    .getByRole("link", { name: "Poplin Shirt" })
    .getAttribute("href");
  await expectQualityPage(page, href ?? "");
});

test("a wide table scrolls inside the page", async ({ page }) => {
  await page.goto("/app/explore?market=RS&brand=demo-atelier");
  await page.getByRole("link", { name: "Poplin Shirt" }).click();
  const table = page.getByRole("region", { name: "Garment measurements" });
  await table.locator("table").evaluate((element) => {
    element.style.minWidth = "2000px";
  });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
