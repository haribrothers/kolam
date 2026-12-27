import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.SITE_PORT ?? 3100);
// SITE_URL runs the tests against a deployed site (such as staging) instead of a local server.
const siteUrl = process.env.SITE_URL?.replace(/\/$/, "");
export const stagingToken = process.env.E2E_REGISTRY_TOKEN ?? "e2e-staging-token";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  // Without a graphics card everything that moves is drawn many times slower.
  timeout: process.env.CI ? 240_000 : 120_000,
  expect: { timeout: process.env.CI ? 20_000 : 5_000 },
  use: { baseURL: siteUrl ?? `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "e2e", testMatch: /.*\.e2e\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "a11y", testMatch: /.*\.a11y\.ts/, use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: siteUrl
    ? undefined
    : {
        // The built Cloudflare Worker, run locally: the same code that serves staging.
        command: `pnpm exec wrangler dev --port ${port} --var KOLAM_REGISTRY_TOKEN:${stagingToken}`,
        url: `http://localhost:${port}`,
        reuseExistingServer: !process.env.CI,
        env: { WRANGLER_SEND_METRICS: "false" },
        timeout: 120_000,
      },
});
