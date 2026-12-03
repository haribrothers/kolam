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
  timeout: 120_000,
  use: { baseURL: siteUrl ?? `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "e2e", testMatch: /.*\.e2e\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "a11y", testMatch: /.*\.a11y\.ts/, use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: siteUrl
    ? undefined
    : {
        command: `pnpm exec next start --port ${port}`,
        url: `http://localhost:${port}`,
        reuseExistingServer: !process.env.CI,
        env: { KOLAM_REGISTRY_TOKEN: stagingToken },
        timeout: 120_000,
      },
});
