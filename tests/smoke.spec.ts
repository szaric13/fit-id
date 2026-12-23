import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  "/",
  "/create-fit-id",
  "/terms",
  "/privacy",
  "/contact",
  "/design-system",
  "/app",
  "/app/wardrobe",
];

for (const path of pages) {
  test(`${path} is accessible and fits the viewport`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    // Reduced motion shows the final state, which is what axe must measure.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    // Scroll through so every reveal-on-scroll block is displayed.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("the primary call to action does not pretend sign-up works", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Create your Fit ID" })
    .click();
  await expect(page).toHaveURL("/create-fit-id");
  await expect(
    page.getByRole("heading", { name: "Accounts are not open yet." }),
  ).toBeVisible();
  await expect(page.locator("form, input")).toHaveCount(0);
});

test("every example brand is marked as coming soon", async ({ page }) => {
  await page.goto("/");
  const brands = page.locator("#brands li");
  await expect(brands).toHaveCount(5);
  for (const brand of await brands.all()) {
    await expect(brand).toContainText("Coming soon");
  }
});

test("app navigation opens a section and marks it as current", async ({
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

test("an unknown app section returns 404", async ({ page }) => {
  const response = await page.goto("/app/does-not-exist");
  expect(response?.status()).toBe(404);
});
