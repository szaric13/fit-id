import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

const mailUrl = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// Safety stop: these tests create accounts, so never aim them at a real project.
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(supabaseUrl)) {
  throw new Error("Account tests only run against a local Supabase stack.");
}

export const password = "correct horse battery";
export const newEmail = () => `test-${randomUUID()}@example.com`;

type MailList = { messages: { ID: string; Subject: string }[] };

export async function countEmails(address: string) {
  const query = encodeURIComponent(`to:"${address}"`);
  const response = await fetch(`${mailUrl}/api/v1/search?query=${query}`);
  return ((await response.json()) as MailList).messages;
}

/** Returns the path of the FIT ID link in the newest matching email. */
export async function linkFromEmail(address: string, subject: RegExp) {
  let id: string | undefined;
  await expect(async () => {
    id = (await countEmails(address)).find((m) => subject.test(m.Subject))?.ID;
    expect(id).toBeTruthy();
  }).toPass({ timeout: 10_000 });

  const response = await fetch(`${mailUrl}/api/v1/message/${id}`);
  const { HTML } = (await response.json()) as { HTML: string };
  const href = HTML.match(/href="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
  const url = new URL(href ?? "");
  return url.pathname + url.search;
}

export async function submitSignUp(page: Page, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Repeat password", { exact: true }).fill(password);
  await page.getByLabel(/I accept the/).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByRole("heading", { name: "Check your inbox" }),
  ).toBeVisible();
}

export async function createAccount(page: Page, email = newEmail()) {
  await submitSignUp(page, email);
  await page.goto(await linkFromEmail(email, /Confirm/));
  await page.getByRole("button", { name: "Confirm email" }).click();
  await expect(page).toHaveURL("/app/fit-id");
  return email;
}

export async function submitLogin(page: Page, email: string, secret: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Log in" }).click();
}

/** Signs in straight at the API, the way an attacker with an account could. */
export async function accessToken(email: string) {
  const response = await fetch(
    `${supabaseUrl}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: { apikey: supabaseKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    },
  );
  const { access_token, user } = await response.json();
  return { token: access_token as string, id: user.id as string };
}

/** Calls the database API directly, past every check in the app. */
export async function rest(
  token: string | null,
  path: string,
  method = "GET",
  body?: object,
) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: supabaseKey,
      "Content-Type": "application/json",
      // Replacing an existing row needs update rights, so only when asked.
      Prefer: path.includes("on_conflict")
        ? "return=representation,resolution=merge-duplicates"
        : "return=representation",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body && JSON.stringify(body),
  });
  // Functions without a result answer with an empty body.
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

/** Saves body measurements without going through the forms. */
export async function setBody(token: string, values: Record<string, number>) {
  const { status } = await rest(
    token,
    "body_measurements?on_conflict=user_id,measurement_type",
    "POST",
    Object.entries(values).map(([measurement_type, value]) => ({
      measurement_type,
      value,
      confidence: "high",
    })),
  );
  expect([200, 201]).toContain(status);
}
