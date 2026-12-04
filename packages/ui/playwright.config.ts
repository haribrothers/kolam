import { defineConfig, devices } from "@playwright/test";

// Visual tests: every component's states demo in light, dark and high contrast at the default
// density, with both primitives compared against one baseline. Baselines are made in the same
// Linux image CI uses (scripts/visual/update-baselines.sh).
export default defineConfig({
  testDir: "visual",
  testMatch: /.*\.visual\.ts/,
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  outputDir: "visual-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never", outputFolder: "visual-report" }]]
    : "list",
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled" } },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:4402",
    viewport: { width: 1024, height: 768 },
    reducedMotion: "reduce",
  },
  webServer: {
    command:
      "pnpm exec vite build --config states/vite.config.ts && pnpm exec vite preview --config states/vite.config.ts",
    url: "http://localhost:4402",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
