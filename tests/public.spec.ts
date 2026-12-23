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

test("the health check answers", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(await response.json()).toEqual({ status: "ok" });
});

test("redirects keep the public address behind a hosting proxy", async ({
  request,
}) => {
  const response = await request.get("/app", {
    maxRedirects: 0,
    headers: {
      Host: "fit-id.onrender.com",
      "X-Forwarded-Host": "fit-id.onrender.com",
      "X-Forwarded-Proto": "https",
    },
  });
  const target = new URL(
    response.headers().location,
    "https://fit-id.onrender.com",
  );
  expect(target.href).toBe("https://fit-id.onrender.com/login?next=%2Fapp");
});

test("search engines are asked not to list the unfinished site", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
});

test("pages may only talk to this site", async ({ page }) => {
  await page.goto("/");
  const answer = await page.evaluate(() =>
    fetch("https://example.com/", { method: "POST", mode: "no-cors" }).then(
      () => "sent",
      () => "blocked",
    ),
  );
  expect(answer).toBe("blocked");
});
