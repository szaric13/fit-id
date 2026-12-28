import { expect, test } from "@playwright/test";
import { accessToken, createAccount, setBody } from "./helpers/accounts";
import { createTestProduct, productId } from "./helpers/catalog";
import { expectQualityPage } from "./helpers/page-quality";
import { serveTestImage } from "./helpers/try-on";

// Chromium films a moving test pattern, without any person in it.
test.use({
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});

test("the mirror runs on the device and sends nothing", async ({ page }) => {
  test.slow();
  const { token } = await accessToken(await createAccount(page));
  await setBody(token, { chest: 90, shoulder_width: 39 });
  await page.goto(`/app/explore/${await productId("shirt-01")}`);
  await page.getByRole("link", { name: "Live mirror" }).click();
  await expect(page.getByLabel("Product")).toHaveValue(
    await productId("shirt-01"),
  );
  await expect(page.getByRole("radio", { name: "M Your size" })).toBeChecked();

  const requests: string[] = [];
  page.on("request", (request) => {
    const isLocal = /^(blob|data):/.test(request.url());
    if (!isLocal) requests.push(`${request.method()} ${request.url()}`);
  });
  await page.getByRole("button", { name: "Start the camera" }).click();
  await expect(page.getByText("Step into the picture")).toBeVisible({
    timeout: 40_000,
  });
  const picture = page.getByRole("img", { name: /Camera picture/ });
  await expect(picture).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Take a picture/ }),
  ).toBeFocused();

  // The picture of a fabric loads when it is needed.
  await expect(page.getByText(/The fabric is an AI-generated/)).toBeVisible();
  await expect.poll(() => requests.join()).toContain("/garments/shirt-1.webp");
  // And its back, for when someone turns around.
  await expect
    .poll(() => requests.join())
    .toContain("/garments/shirt-back-1.webp");
  expect(requests.join()).not.toContain("hoodie");
  await page.getByLabel("Product").selectOption(await productId("hoodie-01"));
  await expect.poll(() => requests.join()).toContain("/garments/hoodie-5.webp");
  await page.getByLabel("Product").selectOption(await productId("shirt-01"));

  await page.getByRole("radio", { name: "Blue" }).check();
  await page.getByRole("radio", { name: "L", exact: true }).check();
  await page.getByLabel("Product").selectOption(await productId("coat-01"));
  await expect(page.getByRole("radio", { name: "Camel" })).toBeChecked();
  // The chosen size carries over, because the coat comes in L as well.
  await expect(page.getByRole("radio", { name: /^L( |$)/ })).toBeChecked();
  await page.getByRole("button", { name: /Take a picture/ }).click();
  // Counts down for 5 seconds, which takes longer while other tests use the
  // same processor for their own camera pictures.
  await expect(page.getByAltText("You with Double-Faced")).toBeVisible({
    timeout: 30_000,
  });
  await expect(
    page.getByRole("link", { name: "Save to this device" }),
  ).toHaveAttribute("href", /^blob:/);

  await page.getByRole("button", { name: "Turn off the camera" }).click();
  await expect(picture).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Start the camera" }),
  ).toBeFocused();
  const live = () =>
    page.evaluate(() => {
      const stream = document.querySelector("video")?.srcObject;
      return stream instanceof MediaStream && stream.active;
    });
  expect(await live()).toBe(false);
  // Leaving closes the model, which is when some versions send a report.
  await page.getByRole("link", { name: "Wardrobe" }).click();
  await expect(page).toHaveURL("/app/wardrobe");

  // Only files of this site were loaded, and no picture or report was sent.
  const origin = new URL(page.url()).origin;
  for (const request of requests) expect(request).toContain(`GET ${origin}/`);
});

test("the mirror page is accessible on every screen", async ({ page }) => {
  await createAccount(page);
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await expectQualityPage(page, "/app/try-on/live");
  }
});

test("a photo for AI try-on can be taken with the camera", async ({ page }) => {
  test.slow();
  await createAccount(page);
  const product = await createTestProduct({ tryOnImage: true });
  await serveTestImage(page);
  try {
    await page.goto(`/app/try-on?product=${product.id}`);
    await page.getByLabel(/I am 18 or older/).check();
    await page.getByLabel(/^I agree that/).check();
    await page.getByRole("button", { name: "Agree and continue" }).click();
    await page.getByRole("button", { name: "Use the camera" }).click();
    await expect(page.getByLabel("Camera preview")).toBeVisible();
    const shutter = page.getByRole("button", { name: /Take photo in/ });
    await expect(shutter).toBeFocused();
    await shutter.click();
    // The test camera films in low resolution, so the photo may be refused,
    // but it has to arrive as an upright picture.
    await expect(
      page
        .getByAltText("Your uploaded photo")
        .or(page.getByText(/Choose a larger photo/)),
    ).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Camera preview")).toBeHidden();
  } finally {
    await product.remove();
  }
});

test("a blocked camera is explained, without loading anything", async ({
  page,
}) => {
  await createAccount(page);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Permission denied", "NotAllowedError");
    };
  });
  const loaded: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/vision/")) loaded.push(request.url());
  });
  await page.goto("/app/try-on/live");
  await page.getByRole("button", { name: "Start the camera" }).click();
  await expect(page.getByText(/The camera is blocked/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start the camera" }),
  ).toBeEnabled();
  expect(loaded).toEqual([]);
});
