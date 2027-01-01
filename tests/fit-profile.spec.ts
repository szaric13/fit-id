import { expect, test, type Page } from "@playwright/test";
import {
  accessToken,
  createAccount,
  password,
  submitLogin,
  supabaseKey,
  supabaseUrl,
} from "./helpers/accounts";

const row = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}`) });

async function saveChest(page: Page, value: string, unit = "cm") {
  await page.getByLabel(`Chest (${unit})`).fill(value);
  await page.getByLabel("How did you measure?").selectOption("high");
  await page.getByRole("button", { name: "Save chest" }).click();
  // Waits for the answer itself. On a busy machine it can take a while, and
  // any other message then shows up in the report.
  await expect(
    page.getByRole("region").filter({ hasText: "How did you measure?" }),
  ).toContainText("Saved.", { timeout: 15_000 });
}

test("profile and measurements are still there after logging back in", async ({
  page,
}) => {
  const email = await createAccount(page);
  await page.getByLabel("Name").fill("Mila Šarić");
  await page.getByLabel("Height (cm)").fill("178");
  await page.getByLabel("Weight (kg)").fill("70,5");
  await page.getByLabel("Preferred fit").selectOption("relaxed");
  await page.getByLabel("How clothes should feel").selectOption("looser");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await expect(page.getByLabel("Preferred fit")).toHaveValue("relaxed");

  await row(page, "Chest").click();
  await saveChest(page, "97,5");
  await expect(row(page, "Chest")).toContainText("97.5 cm");
  await expect(page.getByText("1 of 6 main measurements")).toBeVisible();

  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/login?next=/app/fit-id");
  await submitLogin(page, email, password);

  await expect(page).toHaveURL("/app/fit-id");
  await expect(page.getByLabel("Name")).toHaveValue("Mila Šarić");
  await expect(page.getByLabel("Height (cm)")).toHaveValue("178");
  await expect(page.getByLabel("Weight (kg)")).toHaveValue("70.5");
  await expect(page.getByLabel("Preferred fit")).toHaveValue("relaxed");
  await expect(page.getByLabel("How clothes should feel")).toHaveValue(
    "looser",
  );
  await expect(row(page, "Chest")).toContainText("97.5 cm");
});

test("saving keeps the keyboard in place and cannot run twice", async ({
  page,
}) => {
  await createAccount(page);
  await row(page, "Chest").click();
  await page.getByLabel("Chest (cm)").fill("97");
  await page.getByLabel("How did you measure?").selectOption("high");

  // Holds the answer back, so that the button stays in its pending state.
  let requests = 0;
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/app/fit-id", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    requests += 1;
    await held;
    await route.continue();
  });

  await page.getByRole("button", { name: "Save chest" }).press("Enter");
  const saving = page.getByRole("button", { name: "Saving…" });
  await expect(saving).toBeDisabled();
  await expect(saving).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByLabel("Chest (cm)").press("Enter");
  await saving.focus();
  answer();

  await expect(row(page, "Chest")).toContainText("97 cm");
  await expect(page.getByRole("button", { name: "Save chest" })).toBeFocused();
  expect(requests).toBe(1);
});

test("a lost connection does not lose what was typed", async ({ page }) => {
  await createAccount(page);
  await page.getByLabel("Name").fill("Mila");
  await page.getByLabel("Preferred fit").selectOption("slim");
  await page.context().setOffline(true);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/We could not finish this/)).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Mila");
  await expect(page.getByLabel("Preferred fit")).toHaveValue("slim");

  await page.context().setOffline(false);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Mila");
});

test("switching units converts what is shown, not what is stored", async ({
  page,
}) => {
  await createAccount(page);
  await page.getByLabel("Height (cm)").fill("177.8");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();

  await page.getByRole("button", { name: "in, lb" }).click();
  await expect(page.getByLabel("Height (in)")).toHaveValue("70");
  await row(page, "Chest").click();
  await saveChest(page, "38.5", "in");
  await expect(row(page, "Chest")).toContainText("38.5 in");

  await page.getByRole("button", { name: "cm, kg" }).click();
  await expect(page.getByLabel("Height (cm)")).toHaveValue("177.8");
  await expect(row(page, "Chest")).toContainText("97.8 cm");
});

test("a form opened in other units is refused instead of misread", async ({
  page,
}) => {
  await createAccount(page);
  const other = await page.context().newPage();
  await other.goto("/app/fit-id");
  await other.getByRole("button", { name: "in, lb" }).click();
  await expect(other.getByLabel("Height (in)")).toBeVisible();

  await page.getByLabel("Height (cm)").fill("178");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/units changed in another window/)).toBeVisible();
});

test("invalid values are explained and kept in the form", async ({ page }) => {
  await createAccount(page);
  await page.getByLabel("Height (cm)").fill("17.8");
  await page.getByLabel("Preferred fit").selectOption("slim");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(
    page.getByText("Enter a number between 100 cm and 250 cm."),
  ).toBeVisible();
  await expect(page.getByLabel("Height (cm)")).toHaveValue("17.8");
  await expect(page.getByLabel("Preferred fit")).toHaveValue("slim");

  await row(page, "Waist").click();
  await page.getByLabel("Waist (cm)").fill("82");
  await page.getByRole("button", { name: "Save waist" }).click();
  await expect(page.getByText("Choose how you measured.")).toBeVisible();
  await expect(row(page, "Waist")).toContainText("Not added");
});

test("a measurement can be changed and removed", async ({ page }) => {
  await createAccount(page);
  await row(page, "Chest").click();
  await saveChest(page, "97");
  await expect(row(page, "Chest")).toContainText("97 cm");
  // The open panel grows after saving, and must not cut the form off.
  const cutOff = () =>
    page
      .getByRole("region", { name: /^Chest/ })
      .evaluate((panel) => panel.scrollHeight - panel.clientHeight);
  await expect.poll(cutOff).toBeLessThanOrEqual(1);
  await saveChest(page, "99");
  await expect(row(page, "Chest")).toContainText("99 cm");
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(row(page, "Chest")).toContainText("Not added");
  await expect(page.getByRole("button", { name: "Save chest" })).toBeFocused();
  await page.reload();
  await expect(row(page, "Chest")).toContainText("Not added");
});

test("the database keeps every user's body data separate", async ({ page }) => {
  const rest = async (
    token: string | null,
    path: string,
    method = "GET",
    body?: object,
  ) => {
    const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
      method,
      headers: {
        apikey: supabaseKey,
        "Content-Type": "application/json",
        Prefer: "return=representation",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body && JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };

  const a = await accessToken(await createAccount(page));
  await page.context().clearCookies();
  const b = await accessToken(await createAccount(page));

  const rows = {
    profiles: { display_name: "A" },
    body_profiles: { height_cm: 178 },
    body_measurements: {
      measurement_type: "chest",
      value: 97,
      confidence: "high",
    },
  };

  for (const [table, values] of Object.entries(rows)) {
    expect((await rest(a.token, table, "POST", values)).status).toBe(201);
    expect((await rest(a.token, table)).body).toHaveLength(1);

    const target = `${table}?user_id=eq.${a.id}`;
    expect((await rest(b.token, target)).body).toEqual([]);
    expect((await rest(b.token, target, "PATCH", values)).body).toEqual([]);
    expect((await rest(b.token, target, "DELETE")).body).toEqual([]);
    // Writing in A's name, and handing B's own row over to A.
    const forged = { ...values, user_id: a.id };
    expect((await rest(b.token, table, "POST", forged)).status).toBe(403);
    expect((await rest(b.token, table, "POST", values)).status).toBe(201);
    const handover = await rest(
      b.token,
      `${table}?user_id=eq.${b.id}`,
      "PATCH",
      { user_id: a.id },
    );
    expect(handover.status).toBe(403);
    expect((await rest(null, table)).status).toBe(401);
    expect((await rest(a.token, table)).body).toHaveLength(1);
  }

  // The database refuses impossible values even without the app in between.
  const impossible = await rest(a.token, "body_measurements", "POST", {
    measurement_type: "waist",
    value: -5,
    confidence: "high",
  });
  expect(impossible.status).toBe(400);
});
