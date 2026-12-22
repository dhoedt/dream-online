import { defineConfig, devices } from "@playwright/test";

const PORT = 8181;
const SITE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: SITE_URL,
  },
  // Serves the site that `npm test` has just built. Never reuses a server, which could serve another build.
  webServer: {
    command: `npx eleventy-dev-server --dir=_test --port=${PORT}`,
    url: SITE_URL,
    reuseExistingServer: false,
  },
});
