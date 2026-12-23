import { test } from "@playwright/test";
import { createAccount } from "./helpers/accounts";

test("create the shared test account", async ({ page }) => {
  await createAccount(page);
  await page.context().storageState({ path: "tests/.auth/user.json" });
});
