import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import {
  accessToken,
  createAccount,
  linkFromEmail,
  newEmail,
  password,
  rest,
  setBody,
  submitLogin,
} from "./helpers/accounts";
import { adminClient, productId } from "./helpers/catalog";
import { expectQualityPage } from "./helpers/page-quality";
import { prepareForTryOn, storage } from "./helpers/try-on";

const section = (page: Page, name: string) =>
  page.locator("section").filter({
    has: page.getByRole("heading", { name, exact: true }),
  });

test("guessing passwords is stopped, for that visitor only", async ({
  browser,
  page: owner,
}) => {
  test.slow();
  const email = await createAccount(owner);
  const visit = async (ip: string) => {
    const context = await browser.newContext({
      extraHTTPHeaders: { "CF-Connecting-IP": ip },
    });
    return context.newPage();
  };
  const attacker = await visit(`attacker-${randomUUID()}`);
  await attacker.goto("/login");
  for (let i = 0; i < 20; i++) {
    await submitLogin(attacker, email, `wrong password ${i}`);
    await expect(
      attacker.getByRole("button", { name: "Log in" }),
    ).toBeEnabled();
  }
  await expect(attacker.getByText(/password is incorrect/)).toBeVisible();
  // Even the correct password is refused now, so a hit cannot be recognised.
  await submitLogin(attacker, email, password);
  await expect(attacker.getByText(/Too many attempts/)).toBeVisible();

  const visitor = await visit(`visitor-${randomUUID()}`);
  await visitor.goto("/login");
  await submitLogin(visitor, email, password);
  await expect(visitor).toHaveURL("/app");
});

test("the email changes after both addresses are confirmed", async ({
  page,
}) => {
  const oldEmail = await createAccount(page);
  const email = newEmail();
  await page.goto("/app/settings");
  const form = section(page, "Email");
  await form.getByLabel("New email").fill(email);
  await form.getByLabel("Your password", { exact: true }).fill("wrong");
  await form.getByRole("button", { name: "Change email" }).click();
  await expect(form.getByText(/not your current password/)).toBeVisible();
  await expect(form.getByLabel("New email")).toHaveValue(email);
  await form.getByLabel("Your password", { exact: true }).fill(password);
  await form.getByRole("button", { name: "Change email" }).click();
  await expect(form.getByText(/sent a link to both/)).toBeVisible();

  await page.goto(await linkFromEmail(oldEmail, /new email/));
  await page.getByRole("button", { name: "Confirm change" }).click();
  await expect(page.getByText(/Now open the link/)).toBeVisible();
  await page.goto("/app/settings");
  await expect(form.getByText(oldEmail)).toBeVisible();

  await page.goto(await linkFromEmail(email, /new email/));
  await page.getByRole("button", { name: "Confirm change" }).click();
  await expect(page.getByText("Your email is changed.")).toBeVisible();
  await page.getByRole("link", { name: "Open settings" }).click();
  await expect(form.getByText(email)).toBeVisible();
  await page.context().clearCookies();
  await page.goto("/login");
  await submitLogin(page, email, password);
  await expect(page).toHaveURL("/app");
});

test("an address that is taken is not revealed", async ({ page }) => {
  const taken = await createAccount(page);
  await page.context().clearCookies();
  await createAccount(page);
  await page.goto("/app/settings");
  const form = section(page, "Email");
  await form.getByLabel("New email").fill(taken);
  await form.getByLabel("Your password", { exact: true }).fill(password);
  await form.getByRole("button", { name: "Change email" }).click();
  await expect(form.getByText(/sent a link to both/)).toBeVisible();
});

test("the news agreement can be given and taken back", async ({ page }) => {
  const { token } = await accessToken(await createAccount(page));
  const active = async () =>
    (
      await rest(
        token,
        "user_consents?consent_type=eq.marketing&withdrawn_at=is.null",
      )
    ).body;
  await page.goto("/app/settings");
  expect(await active()).toHaveLength(0);
  await page.getByRole("button", { name: "Send me news" }).click();
  await expect(page.getByText("You agreed to receive news")).toBeVisible();
  expect(await active()).toHaveLength(1);
  await page.getByRole("button", { name: "Stop sending me news" }).click();
  await expect(page.getByText("You do not receive news")).toBeVisible();
  expect(await active()).toHaveLength(0);
});

test("the export holds the visitor's own data and nobody else's", async ({
  page,
}) => {
  const other = await accessToken(await createAccount(page));
  await setBody(other.token, { chest: 123 });
  await page.context().clearCookies();
  const email = await createAccount(page);
  const user = await accessToken(email);
  await setBody(user.token, { chest: 90 });
  await prepareForTryOn(user);
  await page.goto("/app/settings");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download my data" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("fit-id-data.json");
  const text = readFileSync(await download.path(), "utf8");
  const data = JSON.parse(text);
  expect(data.account).toEqual({ id: user.id, email });
  expect(data.body_measurements).toHaveLength(1);
  expect(data.body_measurements[0].value).toBe(90);
  expect(data.user_consents.length).toBeGreaterThan(0);
  expect(data.pictures_valid_for_one_hour).toHaveLength(1);
  expect(text).not.toContain(other.id);

  await page.context().clearCookies();
  const anonymous = await page.request.get("/app/settings/export", {
    maxRedirects: 0,
  });
  expect(anonymous.status()).toBe(307);
});

test("deleting the account removes everything", async ({ page }) => {
  const email = await createAccount(page);
  const user = await accessToken(email);
  await setBody(user.token, { chest: 90 });
  await prepareForTryOn(user);
  await rest(user.token, "wishlist_items", "POST", {
    product_id: await productId("shirt-01"),
    product_name: "Shirt",
    brand_name: "Demo",
  });

  await page.goto("/app/settings");
  const form = section(page, "Delete account");
  await form.getByRole("button", { name: "Delete my account" }).click();
  await expect(form.getByText("Enter your current password.")).toBeVisible();
  await expect(form.getByText("Confirm this to continue.")).toBeVisible();
  await form.getByLabel("Your password", { exact: true }).fill("wrong");
  await form.getByLabel(/I understand/).check();
  await form.getByRole("button", { name: "Delete my account" }).click();
  await expect(form.getByText(/not your current password/)).toBeVisible();
  await form.getByLabel("Your password", { exact: true }).fill(password);
  await form.getByLabel(/I understand/).check();
  await form.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL("/account-deleted");
  await expectQualityPage(page, "/account-deleted");

  const admin = adminClient();
  const { data, error } = await admin.auth.admin.getUserById(user.id);
  expect(data.user).toBeNull();
  expect(error?.status).toBe(404);
  for (const table of ["products", "brands"] as const) {
    const { count } = await admin
      .from(table)
      .select("*", { count: "exact", head: true });
    expect(count).toBeGreaterThan(0);
  }
  expect((await admin.storage.from("try-on").list(user.id)).data).toEqual([]);
  await page.goto("/app/settings");
  await expect(page).toHaveURL(/\/login/);
  await submitLogin(page, email, password);
  await expect(page.getByText(/password is incorrect/)).toBeVisible();
});

test("the database protects accounts from a borrowed session", async ({
  page,
}) => {
  const user = await accessToken(await createAccount(page));
  await prepareForTryOn(user);
  // Files would be left behind, so the account stays until they are gone.
  const remove = () => rest(user.token, "rpc/delete_own_account", "POST");
  expect((await remove()).body.code).toBe("FT011");
  await storage(user.token, "DELETE", `try-on/${user.id}/photo.jpg`);
  expect((await rest(null, "rpc/delete_own_account", "POST")).status).toBe(401);
  expect((await remove()).status).toBe(204);
  // The session is still signed, but it belongs to nobody.
  expect((await rest(user.token, "profiles")).body).toEqual([]);
});
