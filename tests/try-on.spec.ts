import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import {
  accessToken,
  createAccount,
  rest,
  supabaseUrl,
} from "./helpers/accounts";
import {
  adminClient,
  createTestProduct,
  importEnvironment,
} from "./helpers/catalog";
import { expectQualityPage } from "./helpers/page-quality";
import {
  photo,
  prepareForTryOn,
  serveTestImage,
  start,
  storage,
} from "./helpers/try-on";

test("from agreement to picture, and back to nothing", async ({ page }) => {
  test.slow();
  const user = await accessToken(await createAccount(page));
  const product = await createTestProduct({ tryOnImage: true });
  await serveTestImage(page);
  const file = async (name: string, buffer?: Buffer) => ({
    name,
    mimeType: "image/jpeg",
    buffer: buffer ?? (await photo()),
  });

  try {
    await page.goto(`/app/explore/${product.id}`);
    await page.getByRole("link", { name: "Try it on" }).click();
    await expect(page.getByLabel("Photo of you")).toHaveCount(0);
    await page.getByRole("button", { name: "Agree and continue" }).click();
    await expect(page.getByText("Confirm this to continue.")).toBeVisible();
    await expect(page.getByText("Agree to this to continue.")).toBeVisible();
    await page.getByLabel(/I am 18 or older/).check();
    await page.getByLabel(/^I agree that/).check();
    await page.getByRole("button", { name: "Agree and continue" }).click();

    await expect(page.getByText("Add your photo first.")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Make the picture" }),
    ).toBeDisabled();
    const input = page.getByLabel("Photo of you");
    await input.setInputFiles(await file("fake.jpg", Buffer.from("text")));
    await page.getByRole("button", { name: "Upload photo" }).click();
    await expect(page.getByText(/Choose a JPG, PNG or WebP/)).toBeVisible();
    await input.setInputFiles(
      await file("huge.jpg", Buffer.alloc(8 * 1024 * 1024 + 1)),
    );
    await expect(page.getByText(/at most 8 MB/)).toBeVisible();
    await input.setInputFiles(await file("me.jpg"));
    await page.getByRole("button", { name: "Upload photo" }).click();
    await expect(page.getByAltText("Your uploaded photo")).toBeVisible();

    await page.getByRole("button", { name: "Make the picture" }).click();
    await expect(page.getByText(/Your picture is being made/)).toBeVisible();
    await expect(page.getByText("Your picture is ready.")).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText("Demo, no AI used")).toBeVisible();
    await expect(page.getByText(/not a photo/)).toBeVisible();
    const picture = page.getByAltText(/stands in for the try-on picture/);
    await expect(picture).toBeVisible();
    // Private links carry a token and a short expiry.
    expect(await picture.getAttribute("src")).toContain("/sign/try-on/");
    await page.getByRole("button", { name: "Keep this picture" }).click();
    await expect(page.getByText(/until you delete it/)).toBeVisible();

    const session = new URL(page.url()).pathname;
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await expectQualityPage(page, session);
      await expectQualityPage(page, `/app/try-on?product=${product.id}`);
    }

    await page.getByRole("button", { name: "Take back my agreement" }).click();
    await page.getByRole("button", { name: "Delete everything" }).click();
    await expect(
      page.getByRole("button", { name: "Agree and continue" }),
    ).toBeVisible();
    expect((await rest(user.token, "try_on_sessions")).body).toEqual([]);
    const files = adminClient().storage.from("try-on");
    expect((await files.list(user.id)).data).toEqual([]);
    const { body: consents } = await rest(
      user.token,
      "user_consents?consent_type=eq.try_on",
    );
    expect(consents).toHaveLength(1);
    expect(consents[0].withdrawn_at).not.toBeNull();
  } finally {
    await product.remove();
  }
});

test("a picture that takes too long can be tried again", async ({ page }) => {
  const user = await accessToken(await createAccount(page));
  const product = await createTestProduct({ tryOnImage: true });
  try {
    await prepareForTryOn(user);
    const { body: id } = await start(user.token, product.id);
    await adminClient()
      .from("try_on_sessions")
      .update({ created_at: new Date(Date.now() - 3_600_000).toISOString() })
      .eq("id", id)
      .throwOnError();
    // Someone else's job number, typed into one's own row, is not accepted.
    await rest(user.token, `try_on_sessions?id=eq.${id}`, "PATCH", {
      provider_job: "demo-1",
    });
    await page.goto(`/app/try-on/${id}`);
    await expect(page.getByText(/The service did not respond/)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    expect(
      (await storage(user.token, "GET", `try-on/${user.id}/results/${id}.jpg`))
        .ok,
    ).toBe(false);
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete picture" }).click();
    await expect(page).toHaveURL("/app/try-on");
  } finally {
    await product.remove();
  }
});

test("rules hold for someone who skips the app", async ({ page }) => {
  const a = await accessToken(await createAccount(page));
  await page.context().clearCookies();
  const b = await accessToken(await createAccount(page));
  const product = await createTestProduct({ tryOnImage: true });
  const closed = await createTestProduct();
  const own = `try-on/${a.id}/photo.jpg`;
  const image = await photo();
  const code = async (token: string, id = product.id) =>
    (await start(token, id)).body.code;

  try {
    // No photo and no picture without an agreement.
    expect((await storage(a.token, "POST", own, image)).ok).toBe(false);
    expect(await code(a.token)).toBe("FT002");
    await rest(a.token, "rpc/grant_try_on_consent", "POST", {
      p_version: "test",
    });
    expect(await code(a.token)).toBe("FT003");
    expect((await storage(a.token, "POST", own, image)).ok).toBe(true);
    expect(await code(a.token, closed.id)).toBe("FT006");

    // Files are private, and only two kinds of file names are accepted.
    await prepareForTryOn(b);
    expect((await storage(a.token, "GET", own)).ok).toBe(true);
    for (const token of [b.token, null]) {
      expect((await storage(token, "GET", own)).ok).toBe(false);
      expect((await storage(token, "PUT", own, image)).ok).toBe(false);
      expect((await storage(token, "DELETE", own)).ok).toBe(false);
      const link = own.replace("try-on/", "sign/try-on/");
      const signed = await storage(token, "POST", link, { expiresIn: 60 });
      expect(signed.ok).toBe(false);
    }
    expect((await storage(null, "GET", `public/${own}`)).ok).toBe(false);
    expect((await storage(a.token, "GET", own)).ok).toBe(true);
    const other = `try-on/${a.id}/more.jpg`;
    expect((await storage(a.token, "POST", other, image)).ok).toBe(false);
    const html = await fetch(`${supabaseUrl}/storage/v1/object/${own}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${a.token}`,
        "Content-Type": "text/html",
      },
      body: "<script></script>",
    });
    expect(html.ok).toBe(false);

    // Five tries a day, also when the pictures are deleted in between.
    const forged = { user_id: a.id, product_name: "x", brand_name: "x" };
    expect(
      (await rest(a.token, "try_on_sessions", "POST", forged)).status,
    ).toBe(403);
    const starts = await Promise.all(
      Array.from({ length: 5 }, () => start(a.token, product.id)),
    );
    expect(starts.map(({ status }) => status)).toEqual(Array(5).fill(200));
    expect((await rest(b.token, "try_on_sessions")).body).toEqual([]);
    const target = `try_on_sessions?user_id=eq.${a.id}`;
    expect((await rest(b.token, target, "DELETE")).body).toEqual([]);
    expect((await rest(a.token, target, "DELETE")).body).toHaveLength(5);
    expect(await code(a.token)).toBe("FT004");
    for (const table of ["try_on_usage", "try_on_settings"]) {
      expect((await rest(a.token, table)).status).toBe(403);
    }
    const { status } = await rest(a.token, "rpc/expired_try_on_files", "POST");
    expect(status).toBe(403);
  } finally {
    await product.remove();
    await closed.remove();
  }
});

test("the cleanup command deletes only what has expired", async ({ page }) => {
  const user = await accessToken(await createAccount(page));
  const product = await createTestProduct({ tryOnImage: true });
  const admin = adminClient();
  try {
    await prepareForTryOn(user);
    const sessions: Record<string, string> = {};
    for (const name of ["old", "oldKept", "fresh"]) {
      const { body: id } = await start(user.token, product.id);
      sessions[name] = id;
      const path = `try-on/${user.id}/results/${id}.jpg`;
      expect((await storage(user.token, "POST", path, await photo())).ok).toBe(
        true,
      );
      await admin
        .from("try_on_sessions")
        .update({
          status: "succeeded",
          kept: name === "oldKept",
          ...(name === "fresh"
            ? {}
            : {
                created_at: new Date(Date.now() - 8 * 86_400_000).toISOString(),
              }),
        })
        .eq("id", id)
        .throwOnError();
    }
    const cleanup = () =>
      promisify(execFile)("npm", ["run", "-s", "try-on:cleanup"], {
        env: importEnvironment(),
      });
    const files = async () => {
      const { data } = await admin.storage
        .from("try-on")
        .list(`${user.id}/results`);
      return data?.map(({ name }) => name.replace(".jpg", "")).sort();
    };

    await cleanup();
    expect(await files()).toEqual([sessions.oldKept, sessions.fresh].sort());
    expect((await rest(user.token, "try_on_sessions")).body).toHaveLength(2);
    expect(
      (await storage(user.token, "GET", `try-on/${user.id}/photo.jpg`)).ok,
    ).toBe(true);

    // Without an agreement nothing may stay, not even kept pictures.
    await rest(user.token, "rpc/withdraw_try_on_consent", "POST");
    await cleanup();
    expect(await files()).toEqual([]);
    expect((await admin.storage.from("try-on").list(user.id)).data).toEqual([]);
  } finally {
    await product.remove();
  }
});
