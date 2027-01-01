import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import {
  accessToken,
  createAccount,
  password,
  rest,
  setBody,
  submitLogin,
} from "./helpers/accounts";
import { createTestProduct, productId } from "./helpers/catalog";
import { expectQualityPage } from "./helpers/page-quality";

const cards = (page: Page) => page.getByRole("article");
const smartSize = (page: Page) =>
  page.getByRole("region", { name: "Smart Size" });

async function logInAgain(page: Page, email: string, path: string) {
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL("/");
  await page.goto(`/login?next=${path}`);
  await submitLogin(page, email, password);
  await expect(page).toHaveURL(path);
}

async function expectQualityOnAllSizes(page: Page, path: string) {
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await expectQualityPage(page, path);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

test("a saved product stays in the wishlist with price and size", async ({
  page,
}) => {
  const email = await createAccount(page);
  const { token } = await accessToken(email);
  await page.goto(`/app/explore/${await productId("shirt-01")}`);
  await page.getByRole("button", { name: "Save to wishlist" }).click();
  await expect(
    page.getByRole("button", { name: "Remove from wishlist" }),
  ).toBeVisible();

  await logInAgain(page, email, "/app/wishlist");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText("Poplin Shirt");
  await expect(cards(page)).toContainText("RSD 6,490");
  await expect(cards(page)).toContainText("No size suggestion yet");

  await setBody(token, { chest: 90, shoulder_width: 39 });
  await page.reload();
  await expect(cards(page)).toContainText("Your size: M");
  await expectQualityOnAllSizes(page, "/app/wishlist");

  await page.getByRole("button", { name: "Remove from wishlist" }).click();
  await expect(page.getByText("Nothing saved yet")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  expect((await rest(token, "wishlist_items")).body).toEqual([]);
});

test("a bought product moves to the wardrobe and improves the size", async ({
  page,
}) => {
  const { token } = await accessToken(await createAccount(page));
  await setBody(token, { chest: 90, shoulder_width: 39 });
  const product = `/app/explore/${await productId("shirt-01")}`;
  await page.goto(product);
  await smartSize(page).getByRole("button", { name: "Find my size" }).click();
  await expect(smartSize(page).getByRole("definition").first()).toHaveText("M");
  await page.getByRole("button", { name: "Save to wishlist" }).click();
  await expect(
    page.getByRole("button", { name: "Remove from wishlist" }),
  ).toBeVisible();

  await page.goto("/app/wishlist");
  await page.getByRole("link", { name: "I bought it" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Poplin Shirt",
  );
  await page.getByRole("button", { name: "Add to wardrobe" }).click();
  await expect(page.getByText("Choose the size you have.")).toBeVisible();

  await page.getByLabel("Size and color").selectOption("M, White");
  await page.getByLabel("Bought on").fill("2026-11-05");
  await page.getByLabel("How it fits").selectOption("too_small");
  await page.getByLabel("Note").fill("Tight across the back.");
  await page.getByRole("button", { name: "Add to wardrobe" }).click();
  await expect(page).toHaveURL("/app/wardrobe");
  await expect(cards(page)).toContainText("Poplin Shirt");
  await expect(cards(page)).toContainText("Size M, White");
  await expect(cards(page)).toContainText("Too small");
  await expect(cards(page)).toContainText("Demo");
  expect((await rest(token, "wishlist_items")).body).toEqual([]);

  // The answer from the wardrobe rules out M for this product.
  await page.goto(product);
  await expect(smartSize(page).getByRole("definition").first()).toHaveText("L");
  await expect(smartSize(page)).toContainText(
    "From your wardrobe: M, too small.",
  );

  // Editing shows what was saved, and a corrected size corrects the answer.
  await page.goto("/app/wardrobe");
  await page.getByRole("link", { name: "Poplin Shirt" }).click();
  await expect(page.getByLabel("Bought on")).toHaveValue("2026-11-05");
  await expect(page.getByLabel("Note")).toHaveValue("Tight across the back.");
  await page.getByLabel("Size and color").selectOption("S, White");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(cards(page)).toContainText("Size S, White");
  await page.goto(product);
  await expect(smartSize(page).getByRole("definition").first()).toHaveText("M");
});

test("a piece of one's own can be added, edited and removed", async ({
  page,
}) => {
  const email = await createAccount(page);
  await page.goto("/app/wardrobe");
  await page.getByRole("link", { name: "Add a piece" }).click();
  await page.getByLabel("Name").fill("Black denim jacket");
  await page.getByLabel("Status").selectOption("ordered");
  await page.getByRole("button", { name: "Add to wardrobe" }).click();
  await expect(page.getByText("Choose a category.")).toBeVisible();
  await expect(page.getByText("Enter the size.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Black denim jacket");
  await expect(page.getByLabel("Status")).toHaveValue("ordered");

  await page.getByLabel("Category").selectOption("other");
  await page.getByLabel("Size").fill("M");
  await page.getByRole("button", { name: "Add to wardrobe" }).click();
  await expect(cards(page)).toContainText("Black denim jacket");
  await expect(cards(page)).toContainText("On its way");
  await expectQualityOnAllSizes(page, "/app/wardrobe");

  await logInAgain(page, email, "/app/wardrobe");
  await page.getByRole("link", { name: "Black denim jacket" }).click();
  await page.getByLabel("Status").selectOption("owned");
  await page.getByLabel("Color").fill("Black");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(cards(page)).toContainText("Size M, Black");

  await page.getByRole("link", { name: "Returned" }).click();
  await expect(page.getByText("No pieces here")).toBeVisible();
  await page.getByRole("link", { name: "In my wardrobe" }).click();
  await page.getByRole("link", { name: "Black denim jacket" }).click();
  await page.getByRole("button", { name: "Remove from wardrobe" }).click();
  await page.getByRole("button", { name: "Keep" }).click();
  const remove = page.getByRole("button", { name: "Remove from wardrobe" });
  await expect(remove).toBeFocused();
  await remove.click();
  await page.getByRole("button", { name: "Remove piece" }).click();
  await expect(page).toHaveURL("/app/wardrobe");
  await expect(page.getByText("Your wardrobe is empty")).toBeVisible();
});

test("pieces keep their name when a product leaves the catalog", async ({
  page,
}) => {
  await createAccount(page);
  const product = await createTestProduct();
  try {
    await page.goto(`/app/explore/${product.id}`);
    await page.getByRole("button", { name: "Save to wishlist" }).click();
    await expect(
      page.getByRole("button", { name: "Remove from wishlist" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Add to wardrobe" }).click();
    await page.getByLabel("Size and color").selectOption("M");
    const leavesWishlist = page.getByLabel("Remove it from my wishlist");
    await leavesWishlist.uncheck();
    // A failed attempt must not tick the box again.
    await page.context().setOffline(true);
    await page.getByRole("button", { name: "Add to wardrobe" }).click();
    await expect(page.getByText(/We could not finish this/)).toBeVisible();
    await expect(leavesWishlist).not.toBeChecked();
    await expect(page.getByLabel("Size and color")).not.toHaveValue("");
    await page.context().setOffline(false);
    await page.getByRole("button", { name: "Add to wardrobe" }).click();
    await expect(page).toHaveURL("/app/wardrobe");

    await product.hide();
    await page.goto("/app/wishlist");
    await expect(cards(page)).toContainText("Short-lived coat");
    await expect(cards(page)).toContainText("No longer in the catalog");
    await page.goto("/app/wardrobe");
    await page.getByRole("link", { name: "Short-lived coat" }).click();
    await page.getByLabel("Size", { exact: true }).fill("L");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(cards(page)).toContainText("Size L");
  } finally {
    await product.remove();
  }
  await page.goto("/app/wardrobe");
  await expect(cards(page)).toContainText("Short-lived coat");
});

test("size history lists suggestions and can be cleared", async ({ page }) => {
  const { token } = await accessToken(await createAccount(page));
  await setBody(token, { chest: 90, shoulder_width: 39 });
  for (const id of ["shirt-01", "knit-01"]) {
    await page.goto(`/app/explore/${await productId(id)}`);
    await smartSize(page).getByRole("button", { name: "Find my size" }).click();
    await expect(page.getByText("Suggested size")).toBeVisible();
  }
  await expectQualityOnAllSizes(page, "/app/history");
  const entries = page.getByRole("main").getByRole("listitem");
  await expect(entries).toHaveCount(2);
  await expect(entries.nth(1)).toContainText("Size M, high confidence");

  await page
    .getByRole("button", { name: "Remove the suggestion for Poplin Shirt" })
    .click();
  await expect(entries).toHaveCount(1);
  // The keyboard goes on from the entry that is left.
  await expect(entries.getByRole("link")).toBeFocused();
  await page.getByRole("button", { name: "Clear history" }).click();
  await expect(page.getByRole("button", { name: "Keep" })).toBeFocused();
  await page.getByRole("button", { name: "Clear history" }).click();
  await expect(page.getByText("No suggestions yet")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  expect((await rest(token, "body_measurements")).body).toHaveLength(2);
});

test("wardrobe and wishlist are private to their owner", async ({ page }) => {
  const a = await accessToken(await createAccount(page));
  await page.context().clearCookies();
  const b = await accessToken(await createAccount(page));
  const product_id = await productId("shirt-01");
  const rows = {
    wishlist_items: { product_id, product_name: "Shirt", brand_name: "Demo" },
    wardrobe_items: { name: "Shirt", category: "shirts", size_label: "M" },
  };

  for (const [table, values] of Object.entries(rows)) {
    const created = await rest(a.token, table, "POST", values);
    expect(created.status).toBe(201);
    const target = `${table}?id=eq.${created.body[0].id}`;
    expect((await rest(b.token, target)).body).toEqual([]);
    expect((await rest(b.token, target, "DELETE")).body).toEqual([]);
    const forged = { ...values, user_id: a.id };
    expect((await rest(b.token, table, "POST", forged)).status).toBe(403);
    expect((await rest(null, table)).status).toBe(401);
    expect((await rest(a.token, table)).body).toHaveLength(1);
    if (table === "wardrobe_items") {
      const change = { name: "Changed" };
      expect((await rest(b.token, target, "PATCH", change)).body).toEqual([]);
      const give = await rest(a.token, target, "PATCH", { user_id: b.id });
      expect(give.status).toBe(403);
      // B is still logged in, and A's piece does not open by its address.
      await page.goto(`/app/wardrobe/${created.body[0].id}`);
      await expect(page.getByLabel("Note")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        /not|doesn/i,
      );
    }
  }
  await page.goto(`/app/wardrobe/${randomUUID()}`);
  await expect(page.getByLabel("Note")).toHaveCount(0);
});
