import { expect, test, type Page } from "@playwright/test";
import {
  accessToken,
  countEmails,
  createAccount,
  linkFromEmail,
  newEmail,
  password,
  submitLogin,
  submitSignUp,
  supabaseKey,
  supabaseUrl,
} from "./helpers/accounts";

const logOut = (page: Page) =>
  page.getByRole("button", { name: "Log out", exact: true }).click();

test("private pages send signed-out visitors to login and back", async ({
  page,
  request,
}) => {
  const email = await createAccount(page);
  await logOut(page);
  await expect(page).toHaveURL("/");

  const response = await request.get("/app/settings", { maxRedirects: 0 });
  expect(response.status()).toBe(307);

  await page.goto("/app/wardrobe");
  await expect(page).toHaveURL("/login?next=%2Fapp%2Fwardrobe");
  await submitLogin(page, email, password);
  await expect(page).toHaveURL("/app/wardrobe");
});

test("sign-up reports every invalid field", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByLabel("Repeat password", { exact: true }).fill("other");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Use at least 10 characters.")).toBeVisible();
  await expect(page.getByText(/Accept the terms/)).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("not-an-email");
});

test("logging in without a connection keeps the email only", async ({
  page,
}) => {
  await page.goto("/login");
  await page.context().setOffline(true);
  await submitLogin(page, "someone@example.com", password);
  await expect(page.getByText(/We could not finish this/)).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("someone@example.com");
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");
});

test("an unconfirmed account cannot log in and can get a new link", async ({
  page,
}) => {
  const email = newEmail();
  await submitSignUp(page, email);
  await page.goto("/login");
  await submitLogin(page, email, password);
  await expect(page.getByText("Confirm your email before")).toBeVisible();
  await page.waitForTimeout(1_100); // Supabase allows one email per second.
  await page.getByRole("button", { name: "Send a new link" }).click();
  await expect(
    page.getByText(
      "If this email still has to be confirmed, a new link is on its way.",
    ),
  ).toBeVisible();
  expect(await countEmails(email)).toHaveLength(2);
});

test("opening a confirmation link does not use it up, confirming does", async ({
  page,
}) => {
  const email = newEmail();
  await submitSignUp(page, email);
  const link = await linkFromEmail(email, /Confirm/);
  await page.goto(link);
  await page.goto(link);
  await page.getByRole("button", { name: "Confirm email" }).click();
  await expect(page).toHaveURL("/app/fit-id");
  await page.goto(link);
  await page.getByRole("button", { name: "Confirm email" }).click();
  await expect(page.getByText(/expired or was already used/)).toBeVisible();
});

test("answers do not reveal whether an account exists", async ({ page }) => {
  const existing = await createAccount(page);
  await logOut(page);
  await expect(page).toHaveURL("/");

  // Sign-up and reset show the same confirmation for both addresses.
  await submitSignUp(page, existing);
  await expect(page.getByText(/Then no email will come/)).toBeVisible();
  for (const email of [existing, newEmail()]) {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(
      page.getByRole("heading", { name: "Check your inbox" }),
    ).toBeVisible();

    await page.goto("/login");
    await submitLogin(page, email, "wrong password here");
    await expect(
      page.getByText("The email or password is incorrect."),
    ).toBeVisible();
  }
});

test("the back button does not reveal private pages after logout", async ({
  page,
}) => {
  const email = await createAccount(page);
  await page.goto("/app/settings");
  await expect(page.getByRole("main").getByText(email)).toBeVisible();
  await logOut(page);
  await expect(page).toHaveURL("/");
  // Nothing private may stay behind, not even in a hidden part of the page.
  await expect(page.getByText(email)).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText(email)).toHaveCount(0);
});

test("a password reset replaces the password and ends other sessions", async ({
  page,
  browser,
}) => {
  const email = await createAccount(page);
  const context = await browser.newContext();
  const visitor = await context.newPage();
  const changed = "another long password";

  await visitor.goto("/forgot-password");
  await visitor.getByLabel("Email").fill(email);
  await visitor.getByRole("button", { name: "Send reset link" }).click();
  await visitor.goto(await linkFromEmail(email, /Reset/));
  await visitor.getByLabel("New password", { exact: true }).fill(changed);
  await visitor
    .getByLabel("Repeat new password", { exact: true })
    .fill(changed);
  await visitor.getByRole("button", { name: "Save new password" }).click();
  await expect(visitor).toHaveURL("/app");

  // The first browser still holds an unexpired token, but its session is over.
  await page.goto("/app/settings");
  await expect(page).toHaveURL(/\/login/);
  await submitLogin(page, email, password);
  await expect(
    page.getByText("The email or password is incorrect."),
  ).toBeVisible();
  await submitLogin(page, email, changed);
  await expect(page).toHaveURL("/app");
  await context.close();
});

test("changing the password requires the current one", async ({ page }) => {
  const email = await createAccount(page);
  await logOut(page);
  await expect(page).toHaveURL("/");
  await page.goto("/login?next=/app/settings");
  await submitLogin(page, email, password);
  await expect(page).toHaveURL("/app/settings");

  const change = async (current: string, next: string) => {
    await page.getByLabel("Current password", { exact: true }).fill(current);
    await page.getByLabel("New password", { exact: true }).fill(next);
    await page.getByLabel("Repeat new password", { exact: true }).fill(next);
    await page.getByRole("button", { name: "Change password" }).click();
  };
  await change("not my password", "a brand new password");
  await expect(
    page.getByText("This is not your current password."),
  ).toBeVisible();
  await change(password, "a brand new password");
  await expect(page.getByText(/Password changed/)).toBeVisible();
});

test("logging out everywhere ends sessions on other devices", async ({
  page,
  browser,
}) => {
  const email = await createAccount(page);
  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto("/login");
  await submitLogin(other, email, password);
  await expect(other).toHaveURL("/app");

  await page.goto("/app/settings");
  await page.getByRole("button", { name: "Log out from all devices" }).click();
  await expect(page).toHaveURL("/login");

  await other.goto("/app/settings");
  await expect(other).toHaveURL(/\/login/);
  await context.close();
});

test("another site cannot log a visitor out", async ({ request }) => {
  const response = await request.post("/auth/logout", {
    headers: { "Sec-Fetch-Site": "cross-site" },
    form: {},
    maxRedirects: 0,
  });
  expect(response.status()).toBe(403);
});

test("the session cookie is hidden from scripts", async ({ page }) => {
  await createAccount(page);
  const cookies = await page.context().cookies();
  const session = cookies.filter(({ name }) => name.startsWith("sb-"));
  expect(session.length).toBeGreaterThan(0);
  expect(session.every(({ httpOnly }) => httpOnly)).toBe(true);
  expect(await page.evaluate(() => document.cookie)).not.toContain("sb-");
});

test("consents are recorded and private to their owner", async ({ page }) => {
  const rest = (token: string | null, query = "", init: RequestInit = {}) =>
    fetch(`${supabaseUrl}/rest/v1/user_consents${query}`, {
      ...init,
      headers: {
        apikey: supabaseKey,
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

  const emailA = await createAccount(page);
  await logOut(page);
  await expect(page).toHaveURL("/");
  const emailB = await createAccount(page);
  const a = await accessToken(emailA);
  const b = await accessToken(emailB);

  const own = await (await rest(a.token)).json();
  expect(
    own.map((row: { consent_type: string }) => row.consent_type).sort(),
  ).toEqual(["privacy", "terms"]);
  expect(own.every((row: { user_id: string }) => row.user_id === a.id)).toBe(
    true,
  );

  // B asks for A's rows directly, then tries to write in A's name.
  const foreign = await rest(b.token, `?user_id=eq.${a.id}`);
  expect(await foreign.json()).toEqual([]);
  const insert = await rest(b.token, "", {
    method: "POST",
    body: JSON.stringify({
      user_id: a.id,
      consent_type: "marketing",
      version: "x",
    }),
  });
  expect(insert.status).toBe(403);
  const remove = await rest(a.token, `?user_id=eq.${a.id}`, {
    method: "DELETE",
  });
  expect(remove.status).toBe(403);
  expect((await rest(null)).status).toBe(401);
});

/**
 * The link of Supabase's standard email template. It passes through the auth
 * server, which sends the visitor back with a code instead of our token.
 */
async function standardLink(address: string, subject: RegExp, type: string) {
  const own = new URL(await linkFromEmail(address, subject), "http://x");
  const query = new URLSearchParams({
    token: own.searchParams.get("token_hash") ?? "",
    type,
    redirect_to: `${test.info().project.use.baseURL}${type === "signup" ? "/login" : "/reset-password"}`,
  });
  return `${supabaseUrl}/auth/v1/verify?${query}`;
}

test("a password reset also works with the standard email template", async ({
  page,
  browser,
}) => {
  const email = await createAccount(page);
  await page.context().clearCookies();
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: /Send/ }).click();
  const link = await standardLink(email, /Reset/, "recovery");
  await page.goto(link);
  await expect(page).toHaveURL(/\/reset-password\?code=/);

  // Someone else who sees the address cannot use it without the cookie.
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(page.url());
  const choose = async (target: typeof page, value: string) => {
    await target.getByLabel("New password", { exact: true }).fill(value);
    await target.getByLabel("Repeat new password", { exact: true }).fill(value);
    await target.getByRole("button", { name: "Save new password" }).click();
  };
  await choose(stranger, "stolen horse battery");
  await expect(stranger.getByText(/browser where you asked/)).toBeVisible();

  await choose(page, "a brand new password");
  await expect(page).toHaveURL("/app");
  await page.context().clearCookies();
  await page.goto("/login");
  await submitLogin(page, email, "a brand new password");
  await expect(page).toHaveURL("/app");

  await page.context().clearCookies();
  await page.goto(link);
  await expect(page.getByText(/expired or was already used/)).toBeVisible();
});

test("a sign-up also works with the standard email template", async ({
  page,
}) => {
  const email = newEmail();
  await submitSignUp(page, email);
  await page.goto(await standardLink(email, /Confirm/, "signup"));
  await expect(page.getByText(/Your email is confirmed/)).toBeVisible();
  await submitLogin(page, email, password);
  await expect(page).toHaveURL("/app");
});
