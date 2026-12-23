import { expect, test as setup } from "@playwright/test";
import { accessToken, createAccount } from "./helpers/accounts";
import { adminClient, createTestProduct } from "./helpers/catalog";
import { prepareForTryOn, start } from "./helpers/try-on";

// Runs before all other tests, because these settings apply to everyone.
setup("the owner can stop try-on and cap its daily cost", async ({ page }) => {
  const settings = (values: object) =>
    adminClient()
      .from("try_on_settings")
      .update(values)
      .eq("id", true)
      .throwOnError();
  const user = await accessToken(await createAccount(page));
  await prepareForTryOn(user);
  const product = await createTestProduct({ tryOnImage: true });
  try {
    await settings({ enabled: false });
    expect((await start(user.token, product.id)).body.code).toBe("FT001");
    await settings({ enabled: true, daily_total_limit: 0 });
    expect((await start(user.token, product.id)).body.code).toBe("FT005");
  } finally {
    // Many test runs on one day must not reach the cap.
    await settings({ enabled: true, daily_total_limit: 1_000_000 });
    await product.remove();
  }
});
