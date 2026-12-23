import { defineConfig, devices } from "@playwright/test";

const port = 3100;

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
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "tablet",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 820, height: 1180 },
      },
    },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
