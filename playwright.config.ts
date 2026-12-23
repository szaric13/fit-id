import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Another port lets two groups of projects run side by side.
const port = Number(process.env.TEST_PORT ?? 3100);
const tablet = {
  ...devices["Desktop Chrome"],
  viewport: { width: 820, height: 1180 },
};
const desktop = devices["Desktop Chrome"];
const mobile = devices["Pixel 7"];

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  // Tests run against the production build, so run `npm run build` first.
  webServer: {
    command: `npm run start -- --port ${port}`,
    port,
    // A leftover server would serve files from an older build.
    reuseExistingServer: false,
    // Stands in for the paid service: no AI, no cost, nothing leaves the machine.
    env: { TRY_ON_PROVIDER: "demo", SITE_URL: `http://localhost:${port}` },
  },
  projects: [
    { name: "unit", testMatch: /.*\.unit\.ts/ },
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    { name: "public-desktop", testMatch: /public\.spec\.ts/, use: desktop },
    { name: "public-tablet", testMatch: /public\.spec\.ts/, use: tablet },
    { name: "public-mobile", testMatch: /public\.spec\.ts/, use: mobile },
    ...[
      { name: "app-desktop", use: desktop },
      { name: "app-tablet", use: tablet },
      { name: "app-mobile", use: mobile },
    ].map(({ name, use }) => ({
      name,
      testMatch: /app\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...use, storageState: "tests/.auth/user.json" },
    })),
    {
      name: "catalog",
      testMatch: /catalog\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...desktop, storageState: "tests/.auth/user.json" },
    },
    {
      name: "accounts",
      testMatch:
        /(auth|fit-profile|smart-size|wardrobe|try-on|account|live-mirror)\.spec\.ts/,
      dependencies: ["setup"],
      use: desktop,
    },
  ],
});
