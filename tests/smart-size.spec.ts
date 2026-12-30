import { expect, test, type Page } from "@playwright/test";
import { accessToken, createAccount, rest, setBody } from "./helpers/accounts";
import { productId } from "./helpers/catalog";
import { expectQualityPage } from "./helpers/page-quality";

const panel = (page: Page) => page.getByRole("region", { name: "Smart Size" });
const suggestedSize = (page: Page) =>
  panel(page).getByRole("definition").first();

test("a size is suggested, explained and follows new measurements", async ({
  page,
}) => {
  const { token } = await accessToken(await createAccount(page));
  // The poplin shirt has a chest of 94, 98, 102 and 106 cm in XS to L.
  const path = `/app/explore/${await productId("shirt-01")}`;

  await page.goto(path);
  await expect(panel(page)).toContainText(
    "Add your chest and shoulder width to get a size suggestion.",
  );
  await expect(
    panel(page).getByRole("link", { name: "Add measurements" }),
  ).toHaveAttribute("href", "/app/fit-id");

  await setBody(token, { chest: 90, shoulder_width: 39 });
  await page.reload();
  expect((await rest(token, "fit_recommendations")).body).toEqual([]);
  await panel(page).getByRole("button", { name: "Find my size" }).click();
  await expect(suggestedSize(page)).toHaveText("M");
  await expect(panel(page)).toContainText("L, looser");
  await expect(panel(page).getByRole("row", { name: /^Chest/ })).toContainText(
    "9010212As intended",
  );

  const { body: saved } = await rest(token, "fit_recommendations");
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({
    recommended_size: "M",
    confidence: "high",
    // Exactly these codes: the saved suggestion holds no body measurements.
    explanation: {
      alternative: "L",
      compared: ["chest", "shoulder_width"],
      reasons: [],
    },
  });

  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await expectQualityPage(page, path);
  }

  await setBody(token, { chest: 94 });
  await page.reload();
  await expect(suggestedSize(page)).toHaveText("L");
});

test("an answer about fit changes the suggestion and can be removed", async ({
  page,
}) => {
  const { token } = await accessToken(await createAccount(page));
  await setBody(token, { chest: 90, shoulder_width: 39 });
  await page.goto(`/app/explore/${await productId("shirt-01")}`);
  await panel(page).getByRole("button", { name: "Find my size" }).click();
  await expect(suggestedSize(page)).toHaveText("M");
  await expect(
    panel(page).getByRole("heading", { name: "Smart Size" }),
  ).toBeFocused();

  await panel(page).getByText("Tell us how it fits").click();
  await page.getByRole("button", { name: "Save answer" }).click();
  await expect(page.getByText("Choose the size you tried.")).toBeVisible();
  await expect(page.getByText("Choose how it fits.")).toBeVisible();

  await page.getByLabel("Size you tried").selectOption("M");
  await page.getByLabel("How it fits").selectOption("too_small");
  await page.getByRole("button", { name: "Save answer" }).click();
  await expect(suggestedSize(page)).toHaveText("L");
  await expect(panel(page)).toContainText("Your answer about M was taken");

  await page.reload();
  await expect(panel(page).getByText("M: too small")).toBeVisible();
  await page
    .getByRole("button", { name: "Remove your answer for size M" })
    .click();
  await expect(suggestedSize(page)).toHaveText("M");
  await expect(
    panel(page).getByRole("heading", { name: "Smart Size" }),
  ).toBeFocused();
  expect((await rest(token, "fit_feedback")).body).toEqual([]);
});

test("products without usable data get no invented size", async ({ page }) => {
  const { token } = await accessToken(await createAccount(page));
  await setBody(token, { chest: 90, shoulder_width: 39 });
  await page.goto(`/app/explore/${await productId("tee-02")}`);
  await expect(panel(page)).toContainText("did not supply the measurements");
  await expect(page.getByRole("button", { name: "Find my size" })).toHaveCount(
    0,
  );

  // The visitor's own experience does not need measurements.
  await panel(page).getByText("Tell us how it fits").click();
  await page.getByLabel("Size you tried").selectOption("M");
  await page.getByLabel("How it fits").selectOption("as_expected");
  await page.getByRole("button", { name: "Save answer" }).click();
  await expect(suggestedSize(page)).toHaveText("M");
  await expect(panel(page)).toContainText("You told us that M fits you well.");
  await expect(panel(page).getByRole("table")).toHaveCount(0);

  await page.goto(`/app/explore/${await productId("loafer-01")}`);
  await expect(panel(page)).toContainText("does not cover this category");
});

test("suggestions and answers are private to their owner", async ({ page }) => {
  const a = await accessToken(await createAccount(page));
  await page.context().clearCookies();
  const b = await accessToken(await createAccount(page));
  const product_id = await productId("shirt-01");
  const rows = {
    fit_recommendations: {
      product_id,
      recommended_size: "M",
      confidence: "high",
      rules_version: 1,
    },
    fit_feedback: { product_id, size_label: "M", outcome: "too_small" },
  };

  for (const [table, values] of Object.entries(rows)) {
    expect((await rest(a.token, table, "POST", values)).status).toBe(201);
    const target = `${table}?user_id=eq.${a.id}`;
    expect((await rest(b.token, target)).body).toEqual([]);
    expect((await rest(b.token, target, "PATCH", values)).body).toEqual([]);
    expect((await rest(b.token, target, "DELETE")).body).toEqual([]);
    const forged = { ...values, user_id: a.id };
    expect((await rest(b.token, table, "POST", forged)).status).toBe(403);
    expect((await rest(null, table)).status).toBe(401);
    expect((await rest(a.token, table)).body).toHaveLength(1);
  }
});
