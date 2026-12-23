import { expect, test } from "@playwright/test";
import { safeRedirectPath } from "../src/lib/auth/redirect-path";

for (const path of ["/app", "/app/wardrobe", "/app/explore?page=2"]) {
  test(`keeps ${path}`, () => {
    expect(safeRedirectPath(path)).toBe(path);
  });
}

for (const value of [
  "https://evil.example/app",
  "//evil.example/app",
  "/\\evil.example/app",
  "\t//evil.example/app",
  "javascript:alert(1)",
  "/application",
  "/app/../login",
  "/app/..//evil.example",
  "",
  null,
  undefined,
  ["/app"],
]) {
  test(`replaces ${JSON.stringify(value)} with the default`, () => {
    expect(safeRedirectPath(value)).toBe("/app");
  });
}
