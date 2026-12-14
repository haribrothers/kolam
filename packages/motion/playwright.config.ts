import { defineConfig, devices } from "@playwright/test";

// Motion in a real browser: timing, chunks and reduced motion, on a production build of the test
// pages in e2e/harness. MOTION_E2E_PORT moves the preview server, so a local run never reuses
// another checkout's server.
const port = Number(process.env.MOTION_E2E_PORT ?? 4412);

export default defineConfig({
  testDir: "e2e",
  testMatch: /.*\.e2e\.ts/,
  outputDir: "e2e-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${port}` },
  webServer: {
    command: `pnpm exec vite build --config e2e/harness/vite.config.ts && pnpm exec vite preview --config e2e/harness/vite.config.ts --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
